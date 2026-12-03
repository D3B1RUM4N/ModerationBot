const Discord = require('discord.js')
const { sendModLog } = require('../Functions/modLog')
const { automodDeleted } = require('../Functions/handleAutomod')

module.exports = async (client, deletedMessage) => {
    //console.log("messag suppr : ", deletedMessage.id)

    // suppression du panneau d'un ticket
    const ticket = await client.db.ticket.findFirst({
        where: {
            messageID: deletedMessage.id
        }
    })
    if (ticket) {
        await client.db.ticket.delete({
            where: {
                ticketID: ticket.ticketID
            }
        })
    }

    // log de modération
    if (!deletedMessage.guild || deletedMessage.partial) return
    if (deletedMessage.author?.bot) return
    if (automodDeleted.has(deletedMessage.id)) return

    let Embed = new Discord.EmbedBuilder()
        .setColor("#FF0000")
        .setTitle("🗑️ Message supprimé")
        .setDescription(`**Auteur :** ${deletedMessage.author} (\`${deletedMessage.author.id}\`)\n**Salon :** ${deletedMessage.channel}\n**Message :**\n\`\`\`${deletedMessage.content?.slice(0, 1500) || "vide"}\`\`\``)
        .setTimestamp()

    if (deletedMessage.attachments.size > 0) {
        Embed.addFields({ name: "Fichiers", value: deletedMessage.attachments.map(a => a.name).join("\n").slice(0, 1024) })
    }

    await sendModLog(client, deletedMessage.guild, Embed)
}
