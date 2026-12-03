const Discord = require('discord.js')
const logs = require('../../Functions/log.js')

module.exports = {
    name: "ticket_config",
    description: "Modifie la configuration d'un ticket",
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
            type: "role",
            name: "role",
            description: "Nouveau role pour le support",
            required: false,
            autocomplete: false
        }, {
            type: "channel",
            name: "categorie",
            description: "Catégorie où créer les tickets",
            required: false,
            autocomplete: false
        }, {
            type: "channel",
            name: "logs",
            description: "Salon où envoyer les logs et transcripts",
            required: false,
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

        const role = args.getRole('role')
        const category = args.getChannel('categorie')
        const logChannel = args.getChannel('logs')

        if (!role && !category && !logChannel) return message.reply({ content: "Rien à modifier", ephemeral: true })
        if (category && category.type !== Discord.ChannelType.GuildCategory) return message.reply({ content: "L'option categorie doit être une catégorie", ephemeral: true })
        if (logChannel && !logChannel.isTextBased()) return message.reply({ content: "Le salon de logs doit être un salon textuel", ephemeral: true })

        let data = {}
        if (role) data.roleID = role.id
        if (category) data.categoryID = category.id
        if (logChannel) data.logChannelID = logChannel.id

        await db.ticket.update({
            where: {
                ticketID: ticket.ticketID
            },
            data: data
        })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a modifié la configuration du ticket ${ticket.ticketID}`)
        return message.reply({ content: `Ticket \`${ticket.ticketID}\` modifié avec succès`, ephemeral: true })
    }
}
