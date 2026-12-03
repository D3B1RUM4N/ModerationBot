const Discord = require('discord.js')
const getOrCreateServer = require('./getOrCreateServer')

// cache de la config pour éviter une requête à chaque message
const configCache = new Map()

// Récupère (ou crée) la configuration de modération d'un serveur
async function getModConfig(client, guild) {
    if (configCache.has(guild.id)) return configCache.get(guild.id)

    let config = await client.db.modConfig.findUnique({
        where: { serverID: guild.id }
    })
    if (!config) {
        await getOrCreateServer(client, { guild: guild })
        config = await client.db.modConfig.create({
            data: { serverID: guild.id }
        })
    }

    configCache.set(guild.id, config)
    return config
}

// Met à jour la configuration et le cache
async function updateModConfig(client, guild, data) {
    await getModConfig(client, guild)
    const config = await client.db.modConfig.update({
        where: { serverID: guild.id },
        data: data
    })
    configCache.set(guild.id, config)
    return config
}

// Envoie un embed dans le salon de logs de modération (s'il est configuré)
async function sendModLog(client, guild, embed, files) {
    try {
        const config = await getModConfig(client, guild)
        if (!config.logChannelID) return
        const channel = guild.channels.cache.get(config.logChannelID)
        if (!channel) return
        await channel.send({ embeds: [embed], files: files ?? [] })
    } catch (err) {
        console.error("Impossible d'envoyer le log de modération", err)
    }
}

const sanctionColors = {
    warn: "#FFFF00",
    mute: "#FFA500",
    unmute: "#00FF00",
    kick: "#FF8C00",
    ban: "#FF0000",
    tempban: "#FF0000",
    unban: "#00FF00",
    unwarn: "#00FF00",
    automod: "#FF00FF"
}

// Log d'une sanction (sans l'enregistrer)
async function sendSanctionLog(client, guild, { userID, authorID, type, reason, duration }) {
    let Embed = new Discord.EmbedBuilder()
        .setColor(sanctionColors[type] ?? client.color)
        .setTitle(`🔨 ${type.toUpperCase()}`)
        .setDescription(`**Membre :** <@${userID}> (\`${userID}\`)\n**Modérateur :** <@${authorID}>\n**Raison :** \`${reason ?? "Aucune raison donnée"}\`${duration ? `\n**Durée :** \`${formatDuration(duration)}\`` : ""}`)
        .setTimestamp()

    await sendModLog(client, guild, Embed)
}

// Enregistre une sanction dans le casier + log
async function addSanction(client, guild, { userID, authorID, type, reason, duration }) {
    await getOrCreateServer(client, { guild: guild })

    const sanction = await client.db.sanction.create({
        data: {
            serverID: guild.id,
            userID: userID,
            authorID: authorID,
            type: type,
            reason: reason ?? null,
            duration: duration ?? null,
            dateEnd: duration ? new Date(Date.now() + duration * 1000) : null
        }
    })

    await sendSanctionLog(client, guild, { userID, authorID, type, reason, duration })
    return sanction
}

// secondes -> "1j 2h 3min"
function formatDuration(seconds) {
    const d = Math.floor(seconds / 86400)
    const h = Math.floor((seconds % 86400) / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return [d && `${d}j`, h && `${h}h`, m && `${m}min`, s && `${s}s`].filter(Boolean).join(" ") || "0s"
}

module.exports = {
    getModConfig,
    updateModConfig,
    sendModLog,
    sendSanctionLog,
    addSanction,
    formatDuration
}
