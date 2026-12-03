const Discord = require('discord.js')
const { sendModLog } = require('../Functions/modLog')

module.exports = async (client, oldMessage, newMessage) => {
    if (!newMessage.guild || oldMessage.partial) return
    if (newMessage.author?.bot) return
    if (oldMessage.content === newMessage.content) return // embed chargé, pas une modif

    let Embed = new Discord.EmbedBuilder()
        .setColor("#FFA500")
        .setTitle("✏️ Message modifié")
        .setDescription(`**Auteur :** ${newMessage.author} (\`${newMessage.author.id}\`)\n**Salon :** ${newMessage.channel} - [voir le message](${newMessage.url})`)
        .addFields(
            { name: "Avant", value: `\`\`\`${oldMessage.content?.slice(0, 1000) || "vide"}\`\`\`` },
            { name: "Après", value: `\`\`\`${newMessage.content?.slice(0, 1000) || "vide"}\`\`\`` }
        )
        .setTimestamp()

    await sendModLog(client, newMessage.guild, Embed)
}
