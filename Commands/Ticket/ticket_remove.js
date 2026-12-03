const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { getTicketChannel, isSupport } = require('../../Functions/handleTicket')

module.exports = {
    name: "ticket_remove",
    description: "Retire un membre du ticket actuel",
    permission: "Aucune",
    dm: false,
    category: "Ticket",
    options: [
        {
            type: "user",
            name: "membre",
            description: "Le membre à retirer",
            required: true,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const ticketChannel = await getTicketChannel(client, message.channel)
        if (!ticketChannel) return message.reply({ content: "Ce salon n'est pas un ticket", ephemeral: true })
        if (!isSupport(message.member, ticketChannel.ticket)) return message.reply({ content: "Seul le support peut retirer un membre", ephemeral: true })

        let user = args.getUser('membre')
        if (!user) return message.reply({ content: "Membre invalide", ephemeral: true })
        if (user.id === ticketChannel.userID) return message.reply({ content: "Tu ne peux pas retirer l'auteur du ticket", ephemeral: true })
        if (user.id === client.user.id) return message.reply({ content: "Essaie pas de me retirer", ephemeral: true })

        await message.channel.permissionOverwrites.delete(user)

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a retiré ${user.tag} du ticket ${message.channel.name}`)
        await message.reply(`${user} a été retiré du ticket`)
    }
}
