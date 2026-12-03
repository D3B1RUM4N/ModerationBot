const Discord = require('discord.js')

module.exports = {
    name: "userinfo",
    description: "Informations sur un membre",
    permission: Discord.PermissionFlagsBits.ManageMessages,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "user",
            name: "membre",
            description: "Le membre (par défaut : toi)",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        let user = args.getUser('membre') ?? message.user
        user = await client.users.fetch(user.id, { force: true })
        let member = await message.guild.members.fetch(user.id).catch(() => null)

        const warns = await db.warnList.count({
            where: { serverID: message.guild.id, userID: user.id }
        })
        const sanctions = await db.sanction.count({
            where: { serverID: message.guild.id, userID: user.id }
        })

        const ageDays = Math.floor((Date.now() - user.createdTimestamp) / 86400000)

        let Embed = new Discord.EmbedBuilder()
            .setColor(member?.displayHexColor && member.displayHexColor !== "#000000" ? member.displayHexColor : client.color)
            .setTitle(`👤 ${user.tag}`)
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .addFields(
                { name: "ID", value: `\`${user.id}\``, inline: true },
                { name: "Bot", value: user.bot ? "oui" : "non", inline: true },
                { name: "Compte créé", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D> (<t:${Math.floor(user.createdTimestamp / 1000)}:R>)${ageDays < 7 ? "\n⚠️ compte récent" : ""}` }
            )
            .setTimestamp()
            .setFooter({ text: client.user.username, iconURL: message.guild.iconURL({ dynamic: true }) })

        if (member) {
            const roles = member.roles.cache.filter(role => role.id !== message.guild.id).sort((a, b) => b.position - a.position).map(role => `${role}`)
            Embed.addFields(
                { name: "Arrivé sur le serveur", value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D> (<t:${Math.floor(member.joinedTimestamp / 1000)}:R>)` },
                { name: `Rôles (${roles.length})`, value: roles.join(" ").slice(0, 1024) || "aucun" },
                { name: "Booster", value: member.premiumSince ? `depuis <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:R>` : "non", inline: true },
                { name: "Mute", value: member.isCommunicationDisabled() ? `jusqu'à <t:${Math.floor(member.communicationDisabledUntilTimestamp / 1000)}:t>` : "non", inline: true }
            )
        } else {
            Embed.addFields({ name: "Sur le serveur", value: "non" })
        }

        Embed.addFields({ name: "Casier", value: `${warns} warn${warns > 1 ? 's' : ''}, ${sanctions} sanction${sanctions > 1 ? 's' : ''} (\`/casier\`)` })

        return message.reply({ embeds: [Embed] })
    }
}
