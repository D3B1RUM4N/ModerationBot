const Discord = require('discord.js')
const { getTicketChannel, closeTicket } = require('../../Functions/handleTicket')

module.exports = {
    name: "ticket_close",
    description: "Ferme le ticket actuel",
    permission: "Aucune",
    dm: false,
    category: "Ticket",
    options: [
        {
            type: "string",
            name: "raison",
            description: "Raison de la fermeture",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const ticketChannel = await getTicketChannel(client, message.channel)
        if (!ticketChannel) return message.reply({ content: "Ce salon n'est pas un ticket", ephemeral: true })

        const reason = args.getString('raison') ?? "Aucune raison fournie"
        await closeTicket(client, message, reason)
    }
}
