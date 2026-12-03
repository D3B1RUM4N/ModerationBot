const Discord = require('discord.js')

module.exports = {
    name: "ticket_message",
    description: "Ouverture de ticket customisé",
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
        }, {
            type: "string",
            name: "titre",
            description: "Titre du message",
            required: false,
            autocomplete: false
        }, {
            type: "string",
            name: "description",
            description: "Description du ticket",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const ticketID = args.getNumber('ticket')
        const title = args.getString('titre') ?? "Bienvenu dans le ticket"
        const description = args.getString('description') ?? "Pose ta question ici"
        if (title.length > 191) return message.reply({ content: "Le titre est trop long (191 caractères maximum)", ephemeral: true })
        if (description.length > 4096) return message.reply({ content: "La description est trop longue (4096 caractères maximum)", ephemeral: true })

        const ticket = await db.ticket.findFirst({
            where: {
                ticketID: ticketID,
                serverID: message.guild.id
            }
        })
        if (!ticket) return message.reply({ content: "Ticket invalide", ephemeral: true })

        const ticketMessage = await db.ticketMessage.findFirst({
            where: {
                ticketID: ticketID
            }
        })

        // pas de message (ancien ticket) -> on le crée
        if (!ticketMessage) {
            await db.ticketMessage.create({
                data: {
                    ticketID: ticketID,
                    title: title,
                    description: description,
                }
            })
            return message.reply({ content: "Message créé avec succès", ephemeral: true })
        }

        await db.ticketMessage.update({
            where: {
                messageID: ticketMessage.messageID
            },
            data: {
                title: title,
                description: description,
            }
        })

        return message.reply({ content: "Message modifié avec succès", ephemeral: true })
    }
}
