const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { sendSanctionLog } = require('../../Functions/modLog')

module.exports = {
    name: "unwarn",
    description: "Retire un warn",
    permission: Discord.PermissionFlagsBits.ManageMessages,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "number",
            name: "warn",
            description: "ID du warn (indice : /warnlist)",
            required: true,
            autocomplete: false
        }, {
            type: "string",
            name: "raison",
            description: "Raison",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const warnID = args.getNumber("warn")
        const reason = args.getString("raison") ?? "Aucune raison donnée"

        const warn = await db.warnList.findFirst({
            where: {
                warnID: warnID,
                serverID: message.guild.id
            }
        })
        if (!warn) return message.reply({ content: "Warn invalide", ephemeral: true })

        await db.warnList.delete({
            where: { warnID: warn.warnID }
        })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a retiré le warn ${warn.warnID} de ${warn.userID}`)
        await sendSanctionLog(client, message.guild, { userID: warn.userID, authorID: message.user.id, type: "unwarn", reason: `${reason} (warn n°${warn.warnID})` })

        return message.reply(`Warn \`${warn.warnID}\` de <@${warn.userID}> retiré`)
    }
}
