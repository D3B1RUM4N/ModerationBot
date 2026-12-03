const Discord = require('discord.js')
const logs = require('../../Functions/log.js')

module.exports = {
    name: "ticket_delete",
    description: "Supprime un ticket (le message d'ouverture et sa configuration)",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Ticket",
    options: [
        {
            type: "number",
            name: "ticket",
            description: "ID du ticket (indice : en bas du message du ticket)",
            required: true,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const ticketID = args.getNumber('ticket')

        const ticket = await db.ticket.findFirst({
            where: {
                ticketID: ticketID,
                serverID: message.guild.id
            }
        })
        if (!ticket) return message.reply({ content: "Ticket invalide", ephemeral: true })

        // suppression du message avec le bouton
        if (ticket.channelID && ticket.messageID) {
            try {
                const channel = await message.guild.channels.fetch(ticket.channelID)
                const msg = await channel.messages.fetch(ticket.messageID)
                await msg.delete()
            } catch (err) { }
        }

        await db.ticket.delete({
            where: {
                ticketID: ticket.ticketID
            }
        })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a supprimé le ticket ${ticket.ticketID} sur ${message.guild.name}`)
        return message.reply({ content: `Ticket \`${ticket.ticketID}\` supprimé (les salons déjà ouverts ne sont pas supprimés)`, ephemeral: true })
    }
}
