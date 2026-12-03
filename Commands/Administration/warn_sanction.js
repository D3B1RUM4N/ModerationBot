const Discord = require('discord.js')
const ms = require('ms')
const logs = require('../../Functions/log.js')
const getOrCreateServer = require('../../Functions/getOrCreateServer')
const { formatDuration } = require('../../Functions/modLog')

module.exports = {
    name: "warn_sanction",
    description: "Sanctions automatiques selon le nombre de warns",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "string",
            name: "action",
            description: "Action à effectuer",
            required: true,
            choices: [
                { name: "Ajouter un palier", value: "add" },
                { name: "Supprimer un palier", value: "remove" },
                { name: "Lister les paliers", value: "list" }
            ]
        }, {
            type: "number",
            name: "warns",
            description: "[Ajouter / Supprimer] Nombre de warns du palier",
            required: false
        }, {
            type: "string",
            name: "sanction",
            description: "[Ajouter] Sanction appliquée",
            required: false,
            choices: [
                { name: "Mute", value: "mute" },
                { name: "Kick", value: "kick" },
                { name: "Ban", value: "ban" }
            ]
        }, {
            type: "string",
            name: "duree",
            description: "[Ajouter] Durée du mute (ex: 1h, 1d)",
            required: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /warn_sanction ${args.getString("action")}`);

        const action = args.getString("action")
        const warns = args.getNumber("warns")

        if (action === "list") {
            const paliers = await db.warnSanction.findMany({
                where: { serverID: message.guild.id },
                orderBy: { warnCount: "asc" }
            })
            if (paliers.length === 0) return message.reply({ content: "Aucun palier, utilise `/warn_sanction action:Ajouter un palier`", ephemeral: true })

            let Embed = new Discord.EmbedBuilder()
                .setColor(client.color)
                .setTitle("⚖️ Sanctions automatiques")
                .setDescription(paliers.map(p => `**${p.warnCount} warns** -> \`${p.action}\`${p.action === "mute" ? ` (${formatDuration(p.duration)})` : ""}`).join("\n"))
                .setTimestamp()
            return message.reply({ embeds: [Embed], ephemeral: true })
        }

        if (!warns || warns < 1 || warns > 100) return message.reply({ content: "Précise un nombre de `warns` entre 1 et 100", ephemeral: true })
        const warnCount = Math.floor(warns)

        if (action === "remove") {
            const deleted = await db.warnSanction.deleteMany({
                where: { serverID: message.guild.id, warnCount: warnCount }
            })
            if (deleted.count === 0) return message.reply({ content: "Aucun palier pour ce nombre de warns", ephemeral: true })
            return message.reply(`Palier de ${warnCount} warns supprimé`)
        }

        // add
        const sanction = args.getString("sanction")
        if (!sanction) return message.reply({ content: "Précise la `sanction`", ephemeral: true })

        let duration = null
        if (sanction === "mute") {
            const duree = args.getString("duree")
            if (!duree || isNaN(ms(duree)) || ms(duree) <= 0) return message.reply({ content: "Précise une `duree` valide pour le mute (ex: 1h, 1d)", ephemeral: true })
            if (ms(duree) > 2419200000) return message.reply({ content: "Le mute ne peut durer plus de 28 jours", ephemeral: true })
            duration = Math.floor(ms(duree) / 1000)
        }

        await getOrCreateServer(client, message)
        await db.warnSanction.upsert({
            where: { serverID_warnCount: { serverID: message.guild.id, warnCount: warnCount } },
            create: { serverID: message.guild.id, warnCount: warnCount, action: sanction, duration: duration },
            update: { action: sanction, duration: duration }
        })

        return message.reply(`À ${warnCount} warns : \`${sanction}\`${duration ? ` pendant ${formatDuration(duration)}` : ""}`)
    }
}
