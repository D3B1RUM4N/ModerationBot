const Discord = require('discord.js')
const logs = require('./log.js')
const { getModConfig, sendModLog, addSanction } = require('./modLog')

// arrivées récentes par serveur
const joinCache = new Map()
// serveurs en mode raid (serverID -> fin du mode raid)
const raidMode = new Map()

const RAID_DURATION = 5 * 60 * 1000 // 5 minutes

async function kickMember(client, member, reason) {
    try { await member.send(`Tu as été kick du serveur ${member.guild.name} pour la raison suivante :\n \`\`\`${reason}\`\`\` `) } catch (err) { }
    try { await member.kick(reason) } catch (err) { return false }

    await addSanction(client, member.guild, {
        userID: member.id,
        authorID: client.user.id,
        type: "kick",
        reason: reason
    })
    return true
}

// Retourne true si le membre a été kick
module.exports = async (client, member) => {
    if (member.user.bot) return false
    const config = await getModConfig(client, member.guild)

    // âge minimum du compte
    if (config.minAccountAge > 0) {
        const ageDays = (Date.now() - member.user.createdTimestamp) / 86400000
        if (ageDays < config.minAccountAge) {
            return await kickMember(client, member, `Anti-raid : compte trop récent (moins de ${config.minAccountAge} jour${config.minAccountAge > 1 ? 's' : ''})`)
        }
    }

    if (!config.antiRaid) return false

    const now = Date.now()

    // déjà en mode raid -> on kick
    if (raidMode.has(member.guild.id)) {
        if (raidMode.get(member.guild.id) > now) {
            return await kickMember(client, member, "Anti-raid : le serveur est en mode raid, réessaie plus tard")
        }
        raidMode.delete(member.guild.id)
    }

    const recent = (joinCache.get(member.guild.id) ?? []).filter(join => now - join.time < config.raidSeconds * 1000)
    recent.push({ time: now, member: member })
    joinCache.set(member.guild.id, recent)

    if (recent.length >= config.raidJoins) {
        raidMode.set(member.guild.id, now + RAID_DURATION)
        joinCache.delete(member.guild.id)

        logs.log(`[${new Date().toISOString()}]\t Anti-raid déclenché sur ${member.guild.name}`)

        let Embed = new Discord.EmbedBuilder()
            .setColor("#FF0000")
            .setTitle("🚨 Raid détecté")
            .setDescription(`**${recent.length}** arrivées en moins de **${config.raidSeconds}s**.\nLes membres arrivés pendant le raid sont kick et le serveur reste en mode raid pendant **5 minutes**.\n\n**Membres kick :**\n${recent.map(join => `${join.member.user.tag} (\`${join.member.id}\`)`).join("\n").slice(0, 3500)}`)
            .setTimestamp()
        await sendModLog(client, member.guild, Embed)

        for (const join of recent) {
            await kickMember(client, join.member, "Anti-raid : arrivées massives détectées")
        }
        return true
    }

    return false
}
