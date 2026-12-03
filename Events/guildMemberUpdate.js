const Discord = require('discord.js')
const { sendModLog } = require('../Functions/modLog')
const handleBooster = require('../Functions/handleBooster')

module.exports = async (client, oldMember, newMember) => {
    if (oldMember.partial) return

    // rôle booster automatique
    await handleBooster(client, oldMember, newMember)

    // changement de pseudo
    if (oldMember.nickname !== newMember.nickname) {
        let Embed = new Discord.EmbedBuilder()
            .setColor("#00BFFF")
            .setTitle("📝 Pseudo modifié")
            .setDescription(`**Membre :** ${newMember} (\`${newMember.id}\`)\n**Avant :** \`${oldMember.nickname ?? oldMember.user.username}\`\n**Après :** \`${newMember.nickname ?? newMember.user.username}\``)
            .setTimestamp()
        await sendModLog(client, newMember.guild, Embed)
    }

    // changement de rôles
    const added = newMember.roles.cache.filter(role => !oldMember.roles.cache.has(role.id))
    const removed = oldMember.roles.cache.filter(role => !newMember.roles.cache.has(role.id))
    if (added.size > 0 || removed.size > 0) {
        let Embed = new Discord.EmbedBuilder()
            .setColor("#00BFFF")
            .setTitle("🎭 Rôles modifiés")
            .setDescription(`**Membre :** ${newMember} (\`${newMember.id}\`)${added.size > 0 ? `\n**Ajouté :** ${added.map(role => `${role}`).join(" ")}` : ""}${removed.size > 0 ? `\n**Retiré :** ${removed.map(role => `${role}`).join(" ")}` : ""}`)
            .setTimestamp()
        await sendModLog(client, newMember.guild, Embed)
    }
}
