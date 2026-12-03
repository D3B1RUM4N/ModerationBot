const Discord = require('discord.js')
const { formatDuration } = require('../../Functions/modLog')

const typeEmojis = {
    warn: "⚠️",
    mute: "🔇",
    unmute: "🔊",
    kick: "👢",
    ban: "🔨",
    tempban: "⏳",
    unban: "✅"
}

module.exports = {
    name: "casier",
    description: "Affiche l'historique des sanctions d'un membre",
    permission: Discord.PermissionFlagsBits.ManageMessages,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "user",
            name: "membre",
            description: "Le membre",
            required: true,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        let user = args.getUser('membre')
        if (!user) return message.reply({ content: "Membre invalide", ephemeral: true })

        const warns = await db.warnList.findMany({
            where: { serverID: message.guild.id, userID: user.id }
        })
        const sanctions = await db.sanction.findMany({
            where: { serverID: message.guild.id, userID: user.id }
        })

        // on mélange warns et sanctions par date
        const history = [
            ...warns.map(w => ({ type: "warn", id: `W${w.warnID}`, authorID: w.authorID, reason: w.reason, date: w.dateWarn })),
            ...sanctions.map(s => ({ type: s.type, id: `S${s.sanctionID}`, authorID: s.authorID, reason: s.reason, date: s.dateSanction, duration: s.duration }))
        ].sort((a, b) => b.date - a.date)

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle(`📂 Casier de ${user.tag}`)
            .setThumbnail(user.displayAvatarURL())
            .setTimestamp()
            .setFooter({ text: client.user.username, iconURL: message.guild.iconURL({ dynamic: true }) })

        if (history.length === 0) {
            Embed.setDescription("Casier vierge ✨")
            return message.reply({ embeds: [Embed] })
        }

        const count = type => history.filter(h => h.type === type).length
        Embed.setDescription(`**${history.length}** entrée${history.length > 1 ? 's' : ''} : ${count("warn")} warn, ${count("mute")} mute, ${count("kick")} kick, ${count("ban") + count("tempban")} ban\n(les 20 plus récentes)`)

        history.slice(0, 20).forEach(h => {
            Embed.addFields({
                name: `${typeEmojis[h.type] ?? "•"} ${h.type.toUpperCase()} - \`${h.id}\``,
                value: `**Par :** <@${h.authorID}> - <t:${Math.floor(new Date(h.date).getTime() / 1000)}:d>${h.duration ? `\n**Durée :** ${formatDuration(h.duration)}` : ""}\n**Raison :** ${(h.reason ?? "Aucune raison donnée").slice(0, 200)}`
            })
        })

        return message.reply({ embeds: [Embed] })
    }
}
