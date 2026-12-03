const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { sendSanctionLog } = require('../../Functions/modLog')

module.exports = {
    name: "clear_warns",
    description: "Retire tous les warns d'un membre",
    permission: Discord.PermissionFlagsBits.ManageGuild,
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

        const deleted = await db.warnList.deleteMany({
            where: {
                serverID: message.guild.id,
                userID: user.id
            }
        })
        if (deleted.count === 0) return message.reply({ content: "Ce membre n'a pas de warn", ephemeral: true })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a retiré les ${deleted.count} warns de ${user.tag}`)
        await sendSanctionLog(client, message.guild, { userID: user.id, authorID: message.user.id, type: "unwarn", reason: `Tous les warns retirés (${deleted.count})` })

        return message.reply(`${deleted.count} warn${deleted.count > 1 ? 's' : ''} de ${user.tag} retiré${deleted.count > 1 ? 's' : ''}`)
    }
}
