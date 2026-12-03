const Discord = require('discord.js')
const logs = require('./log.js')
const { sendModLog } = require('./modLog')

// Donne / retire le rôle booster quand un membre commence / arrête de booster
module.exports = async (client, oldMember, newMember) => {
    const wasBoosting = !!oldMember.premiumSince
    const isBoosting = !!newMember.premiumSince
    if (wasBoosting === isBoosting) return

    const server = await client.db.server.findFirst({
        where: { serverID: newMember.guild.id }
    })
    if (!server?.boosterRoleID) return

    const role = newMember.guild.roles.cache.get(server.boosterRoleID)
    if (!role) return

    try {
        if (isBoosting) await newMember.roles.add(role, "Boost du serveur")
        else await newMember.roles.remove(role, "Fin du boost")
    } catch (err) {
        return console.error("Impossible de modifier le rôle booster", err)
    }

    logs.log(`[${new Date().toISOString()}]\t ${newMember.user.tag} ${isBoosting ? "booste" : "ne booste plus"} ${newMember.guild.name}`)

    let Embed = new Discord.EmbedBuilder()
        .setColor(isBoosting ? "#F47FFF" : "#808080")
        .setTitle(isBoosting ? "💎 Nouveau boost" : "💎 Fin de boost")
        .setDescription(`${newMember} ${isBoosting ? `booste le serveur et a reçu ${role}` : `ne booste plus le serveur, ${role} retiré`}`)
        .setTimestamp()
    await sendModLog(client, newMember.guild, Embed)
}
