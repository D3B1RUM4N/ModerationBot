const Discord = require('discord.js')

module.exports = {
    name: "ticket_list",
    description: "Liste les tickets du serveur",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Ticket",
    options: [],

    async run(client, message, args, db) {
        const tickets = await db.ticket.findMany({
            where: {
                serverID: message.guild.id
            },
            include: {
                TicketChannel: {
                    where: { closed: false }
                }
            }
        })

        if (tickets.length === 0) return message.reply({ content: "Aucun ticket sur ce serveur, utilise `/ticket` pour en créer un", ephemeral: true })

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle(`🎫 Tickets de ${message.guild.name}`)
            .setThumbnail(message.guild.iconURL({ dynamic: true }))
            .setDescription(`Il y a **${tickets.length}** ticket${tickets.length > 1 ? 's' : ''} sur ce serveur`)
            .setTimestamp()
            .setFooter({ text: client.user.username, iconURL: message.guild.iconURL({ dynamic: true }) })

        tickets.slice(0, 25).forEach(ticket => {
            const open = ticket.TicketChannel.map(t => `<#${t.channelID}>`).join(", ")
            Embed.addFields({
                name: `\`${ticket.ticketID}\` - ${ticket.title}`,
                value: `**Support :** <@&${ticket.roleID}>\n**Salon :** ${ticket.channelID ? `<#${ticket.channelID}>` : "inconnu"}\n**Catégorie :** ${ticket.categoryID ? `<#${ticket.categoryID}>` : "celle du panneau"}\n**Logs :** ${ticket.logChannelID ? `<#${ticket.logChannelID}>` : "aucun"}\n**Ouverts (${ticket.TicketChannel.length}) :** ${open || "aucun"}`.slice(0, 1024)
            })
        })

        return message.reply({ embeds: [Embed], ephemeral: true })
    }
}
