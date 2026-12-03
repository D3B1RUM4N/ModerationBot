const Discord = require('discord.js')
const { sendModLog } = require('../Functions/modLog')

module.exports = async (client, member) => {
    const roles = member.roles?.cache.filter(role => role.id !== member.guild.id).map(role => `${role}`).join(" ") || "aucun"

    let Embed = new Discord.EmbedBuilder()
        .setColor("#FF8C00")
        .setTitle("📤 Départ")
        .setThumbnail(member.user.displayAvatarURL())
        .setDescription(`**Membre :** ${member.user.tag} (\`${member.id}\`)\n**Arrivé :** ${member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "inconnu"}\n**Rôles :** ${roles.slice(0, 1000)}\n**Membres :** \`${member.guild.memberCount}\``)
        .setTimestamp()

    await sendModLog(client, member.guild, Embed)
}
