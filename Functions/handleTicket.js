const Discord = require('discord.js')
const logs = require('./log.js')

// Permissions données au membre et au support dans un salon de ticket
const ticketPermissions = {
    ViewChannel: true,
    EmbedLinks: true,
    AttachFiles: true,
    ReadMessageHistory: true,
    SendMessages: true
}

// Récupère le ticket ouvert lié à un salon (null si ce n'est pas un ticket)
async function getTicketChannel(client, channel) {
    if (!channel) return null
    return await client.db.ticketChannel.findFirst({
        where: {
            channelID: channel.id,
            closed: false
        },
        include: { ticket: true }
    })
}

// Vérifie si le membre fait partie du support du ticket
function isSupport(member, ticket) {
    if (!member) return false
    if (member.permissions.has(Discord.PermissionFlagsBits.ManageChannels)) return true
    return !!ticket && member.roles.cache.has(ticket.roleID)
}

// Bouton "Créer un ticket" (customId : ticket-<ticketID>)
async function openTicket(client, interaction) {
    const ticketID = Number(interaction.customId.split("-")[1])

    const ticket = await client.db.ticket.findFirst({
        where: {
            ticketID: ticketID,
            serverID: interaction.guild.id
        }
    })
    if (!ticket) return interaction.reply({ content: "Ce ticket n'existe plus", ephemeral: true })

    // un seul ticket ouvert par membre et par panneau
    const alreadyOpen = await client.db.ticketChannel.findFirst({
        where: {
            ticketID: ticket.ticketID,
            userID: interaction.user.id,
            closed: false
        }
    })
    if (alreadyOpen) {
        const oldChannel = interaction.guild.channels.cache.get(alreadyOpen.channelID)
        if (oldChannel) return interaction.reply({ content: `Tu as déjà un ticket ouvert : ${oldChannel}`, ephemeral: true })

        // le salon a été supprimé à la main, on ferme l'ancien ticket
        await client.db.ticketChannel.update({
            where: { channelID: alreadyOpen.channelID },
            data: { closed: true, dateClose: new Date(), reason: "Salon supprimé" }
        })
    }

    const role = interaction.guild.roles.cache.get(ticket.roleID)
    if (!role) return interaction.reply({ content: "Le rôle support de ce ticket n'existe plus, préviens un administrateur", ephemeral: true })

    await interaction.deferReply({ ephemeral: true })

    // numéro du ticket
    const newTicket = await client.db.ticket.update({
        where: { ticketID: ticket.ticketID },
        data: { counter: { increment: 1 } }
    })
    const number = String(newTicket.counter).padStart(4, "0")

    let parent = ticket.categoryID ?? interaction.channel.parentId ?? null
    if (parent && !interaction.guild.channels.cache.get(parent)) parent = null

    let channel
    try {
        channel = await interaction.guild.channels.create({
            name: `ticket-${number}-${interaction.user.username}`,
            type: Discord.ChannelType.GuildText,
            parent: parent,
            topic: interaction.user.id,
            permissionOverwrites: [
                { id: interaction.guild.roles.everyone.id, deny: [Discord.PermissionFlagsBits.ViewChannel] },
                { id: interaction.user.id, allow: Object.keys(ticketPermissions) },
                { id: role.id, allow: Object.keys(ticketPermissions) },
                { id: client.user.id, allow: [...Object.keys(ticketPermissions), "ManageChannels"] }
            ]
        })
    } catch (err) {
        console.error("Erreur lors de la création du ticket", err)
        return interaction.editReply({ content: "Impossible de créer le ticket, vérifie mes permissions" })
    }

    await client.db.ticketChannel.create({
        data: {
            channelID: channel.id,
            ticketID: ticket.ticketID,
            serverID: interaction.guild.id,
            userID: interaction.user.id,
            number: newTicket.counter
        }
    })

    const messageTicket = await client.db.ticketMessage.findFirst({
        where: { ticketID: ticket.ticketID }
    })

    let Embed = new Discord.EmbedBuilder()
        .setColor(client.color)
        .setTitle(messageTicket?.title ?? "Bienvenu dans le ticket")
        .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
        .setDescription(messageTicket?.description ?? "Pose ta question ici")
        .setTimestamp()
        .setFooter({ text: `${interaction.user.username} - ticket n°${number}`, iconURL: interaction.guild.iconURL({ dynamic: true }) })

    const btn = new Discord.ActionRowBuilder().addComponents(
        new Discord.ButtonBuilder()
            .setCustomId("close_ticket")
            .setLabel("Fermer le ticket")
            .setStyle(Discord.ButtonStyle.Danger)
            .setEmoji("🔒"),
        new Discord.ButtonBuilder()
            .setCustomId("claim_ticket")
            .setLabel("Prendre en charge")
            .setStyle(Discord.ButtonStyle.Success)
            .setEmoji("🙋")
    )

    await channel.send({ content: `${interaction.user} ${role}`, embeds: [Embed], components: [btn] })
    await interaction.editReply({ content: `Le ticket a été créé dans ${channel}` })

    logs.log(`[${new Date().toISOString()}]\t ${interaction.user.tag} a ouvert le ticket ${channel.name} sur ${interaction.guild.name}`)
    await sendLog(client, interaction.guild, ticket, new Discord.EmbedBuilder()
        .setColor("#00FF00")
        .setTitle("🎫 Ticket ouvert")
        .setDescription(`**Salon :** ${channel}\n**Membre :** ${interaction.user} (\`${interaction.user.id}\`)\n**Panneau :** ${ticket.title} (\`${ticket.ticketID}\`)`)
        .setTimestamp())
}

// Bouton "Prendre en charge"
async function claimTicket(client, interaction) {
    const ticketChannel = await getTicketChannel(client, interaction.channel)
    if (!ticketChannel) return interaction.reply({ content: "Ce salon n'est pas un ticket", ephemeral: true })
    if (!isSupport(interaction.member, ticketChannel.ticket)) return interaction.reply({ content: "Seul le support peut prendre en charge un ticket", ephemeral: true })
    if (ticketChannel.claimedBy) return interaction.reply({ content: `Ce ticket est déjà pris en charge par <@${ticketChannel.claimedBy}>`, ephemeral: true })

    await client.db.ticketChannel.update({
        where: { channelID: ticketChannel.channelID },
        data: { claimedBy: interaction.user.id }
    })

    // on désactive le bouton
    const row = Discord.ActionRowBuilder.from(interaction.message.components[0])
    row.components.forEach(button => {
        if (button.data.custom_id === "claim_ticket") button.setDisabled(true).setLabel(`Pris en charge par ${interaction.user.username}`)
    })
    await interaction.update({ components: [row] })

    await interaction.channel.send(`🙋 ${interaction.user} a pris en charge ce ticket`)
}

// Bouton "Fermer le ticket" -> demande de confirmation
async function askCloseTicket(client, interaction) {
    const ticketChannel = await getTicketChannel(client, interaction.channel)
    if (ticketChannel && ticketChannel.userID !== interaction.user.id && !isSupport(interaction.member, ticketChannel.ticket)) {
        return interaction.reply({ content: "Tu ne peux pas fermer ce ticket", ephemeral: true })
    }

    const btn = new Discord.ActionRowBuilder().addComponents(
        new Discord.ButtonBuilder()
            .setCustomId("close_ticket_confirm")
            .setLabel("Confirmer")
            .setStyle(Discord.ButtonStyle.Danger),
        new Discord.ButtonBuilder()
            .setCustomId("close_ticket_cancel")
            .setLabel("Annuler")
            .setStyle(Discord.ButtonStyle.Secondary)
    )

    await interaction.reply({ content: "Es-tu sûr de vouloir fermer ce ticket ?", components: [btn], ephemeral: true })
}

// Génère le transcript du salon (fichier texte)
async function createTranscript(channel) {
    let messages = []
    let lastID

    while (true) {
        const fetched = await channel.messages.fetch({ limit: 100, before: lastID })
        if (fetched.size === 0) break
        messages.push(...fetched.values())
        lastID = fetched.last().id
        if (fetched.size < 100) break
    }

    const lines = messages.reverse().map(msg => {
        const date = new Date(msg.createdTimestamp).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })
        let content = msg.content || ""
        if (msg.embeds.length > 0) content += msg.embeds.map(e => ` [embed] ${e.title ?? ""} ${e.description ?? ""}`).join("")
        if (msg.attachments.size > 0) content += msg.attachments.map(a => ` [fichier] ${a.url}`).join("")
        return `[${date}] ${msg.author.tag} : ${content}`
    })

    const text = `Transcript du ticket #${channel.name}\n${"=".repeat(40)}\n\n${lines.join("\n")}\n`
    return new Discord.AttachmentBuilder(Buffer.from(text, "utf-8"), { name: `${channel.name}.txt` })
}

// Ferme le ticket (bouton de confirmation ou /ticket_close)
async function closeTicket(client, interaction, reason) {
    const channel = interaction.channel
    const ticketChannel = await getTicketChannel(client, channel)

    if (ticketChannel && ticketChannel.userID !== interaction.user.id && !isSupport(interaction.member, ticketChannel.ticket)) {
        return interaction.reply({ content: "Tu ne peux pas fermer ce ticket", ephemeral: true })
    }

    reason = reason ?? "Aucune raison fournie"
    await interaction.reply({ content: "🔒 Fermeture du ticket dans 5 secondes..." })

    // ancien ticket (créé avant l'enregistrement en base) -> on se base sur le topic
    const userID = ticketChannel?.userID ?? channel.topic
    let transcript
    try { transcript = await createTranscript(channel) } catch (err) { console.error("Erreur lors du transcript", err) }

    if (ticketChannel) {
        await client.db.ticketChannel.update({
            where: { channelID: ticketChannel.channelID },
            data: {
                closed: true,
                closedBy: interaction.user.id,
                reason: reason,
                dateClose: new Date()
            }
        })

        await sendLog(client, interaction.guild, ticketChannel.ticket, new Discord.EmbedBuilder()
            .setColor("#FF0000")
            .setTitle("🔒 Ticket fermé")
            .setDescription(`**Salon :** \`${channel.name}\`\n**Ouvert par :** <@${ticketChannel.userID}>\n**Pris en charge par :** ${ticketChannel.claimedBy ? `<@${ticketChannel.claimedBy}>` : "personne"}\n**Fermé par :** ${interaction.user}\n**Raison :** \`${reason}\``)
            .setTimestamp(), transcript)
    }

    let user = userID ? await client.users.fetch(userID).catch(() => null) : null
    try {
        await user.send({
            content: `Votre ticket de ${interaction.guild.name} a été fermé pour la raison suivante : \`${reason}\``,
            files: transcript ? [transcript] : []
        })
    } catch (err) { }

    logs.log(`[${new Date().toISOString()}]\t ${interaction.user.tag} a fermé le ticket ${channel.name} sur ${interaction.guild.name} (${reason})`)

    setTimeout(() => channel.delete().catch(err => console.error("Impossible de supprimer le ticket", err)), 5000)
}

// Envoie un log dans le salon de logs du panneau (s'il est configuré)
async function sendLog(client, guild, ticket, embed, file) {
    if (!ticket?.logChannelID) return
    const logChannel = guild.channels.cache.get(ticket.logChannelID)
    if (!logChannel) return
    try {
        await logChannel.send({ embeds: [embed], files: file ? [file] : [] })
    } catch (err) {
        console.error("Impossible d'envoyer le log du ticket", err)
    }
}

module.exports = {
    ticketPermissions,
    getTicketChannel,
    isSupport,
    openTicket,
    claimTicket,
    askCloseTicket,
    closeTicket
}
