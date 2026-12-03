const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const getOrCreateServer = require('../../Functions/getOrCreateServer')

module.exports = {
    name: "ticket",
    description: "Envoi le ticket",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Ticket",
    options: [
        {
            type: "role",
            name: "role",
            description: "Role pour le support",
            required: true,
            autocomplete: true
        }, {
            type: "string",
            name: "titre",
            description: "Titre du ticket",
            required: false,
            autocomplete: false
        }, {
            type: "string",
            name: "description",
            description: "Description du ticket",
            required: false,
            autocomplete: false
        }, {
            type: "channel",
            name: "categorie",
            description: "Catégorie où créer les tickets (par défaut : celle de ce salon)",
            required: false,
            autocomplete: false
        }, {
            type: "channel",
            name: "logs",
            description: "Salon où envoyer les logs et transcripts des tickets",
            required: false,
            autocomplete: false
        },
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /ticket dans ${message.channel.name}`)

        const title = args.getString('titre') ?? "Ouverture d'un ticket"
        const description = args.getString('description') ?? "Crée un ticket"
        const role = args.getRole('role')
        if (!role) return message.reply({ content: "Role invalide", ephemeral: true })
        if (title.length > 191) return message.reply({ content: "Le titre est trop long (191 caractères maximum)", ephemeral: true })
        if (description.length > 4096) return message.reply({ content: "La description est trop longue (4096 caractères maximum)", ephemeral: true })

        const category = args.getChannel('categorie')
        if (category && category.type !== Discord.ChannelType.GuildCategory) return message.reply({ content: "L'option categorie doit être une catégorie", ephemeral: true })

        const logChannel = args.getChannel('logs')
        if (logChannel && !logChannel.isTextBased()) return message.reply({ content: "Le salon de logs doit être un salon textuel", ephemeral: true })

        await getOrCreateServer(client, message)

        const ticket = await db.ticket.create({
            data: {
                serverID: message.guild.id.toString(),
                title: title,
                description: description,
                roleID: role.id,
                channelID: message.channel.id,
                categoryID: category?.id ?? null,
                logChannelID: logChannel?.id ?? null
            },
        })

        await db.ticketMessage.create({
            data: {
                title: "Bienvenu dans le ticket",
                description: "Pose ta question ici",
                ticketID: ticket.ticketID
            }
        })

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle(title)
            .setThumbnail(message.guild.iconURL({ dynamic: true }))
            .setDescription(description)
            .setTimestamp()
            .setFooter({ text: `${client.user.username} - ${ticket.ticketID}`, iconURL: message.guild.iconURL({ dynamic: true }) })

        const btn = new Discord.ActionRowBuilder().addComponents(new Discord.ButtonBuilder()
            .setCustomId("ticket-" + ticket.ticketID)
            .setLabel("Créer un ticket")
            .setStyle(Discord.ButtonStyle.Primary)
            .setEmoji("🎫"))


        await message.reply({ content: `Ticket créé avec succès (ID : \`${ticket.ticketID}\`), role support : ${role.name}`, ephemeral: true })
        let messageTicket = await message.channel.send({ embeds: [Embed], components: [btn] })

        await db.ticket.update({
            where: {
                ticketID: ticket.ticketID
            },
            data: {
                messageID: messageTicket.id
            }
        })
    }
}
