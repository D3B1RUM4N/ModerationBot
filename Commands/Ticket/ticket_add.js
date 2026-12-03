const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { getTicketChannel, isSupport, ticketPermissions } = require('../../Functions/handleTicket')

module.exports = {
    name: "ticket_add",
    description: "Ajoute un membre au ticket actuel",
    permission: "Aucune",
    dm: false,
    category: "Ticket",
    options: [
        {
            type: "user",
            name: "membre",
            description: "Le membre à ajouter",
            required: true,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        const ticketChannel = await getTicketChannel(client, message.channel)
        if (!ticketChannel) return message.reply({ content: "Ce salon n'est pas un ticket", ephemeral: true })
        if (!isSupport(message.member, ticketChannel.ticket)) return message.reply({ content: "Seul le support peut ajouter un membre", ephemeral: true })

        let user = args.getUser('membre')
        if (!user) return message.reply({ content: "Membre invalide", ephemeral: true })
        let member = await message.guild.members.fetch(user.id).catch(() => null)
        if (!member) return message.reply({ content: "Membre invalide", ephemeral: true })
        if (user.bot) return message.reply({ content: "Tu ne peux pas ajouter un bot", ephemeral: true })

        await message.channel.permissionOverwrites.create(user, ticketPermissions)

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a ajouté ${user.tag} au ticket ${message.channel.name}`)
        await message.reply(`${user} a été ajouté au ticket`)
    }
}
