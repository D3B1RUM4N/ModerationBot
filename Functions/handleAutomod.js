const Discord = require('discord.js')
const logs = require('./log.js')
const { getModConfig, sendModLog, addSanction, formatDuration } = require('./modLog')

const inviteRegex = /(discord\.gg|discord(app)?\.com\/invite)\/\S+/i
const lienRegex = /https?:\/\/\S+/i

// messages récents par membre pour l'anti-spam (clé : serverID-userID)
const spamCache = new Map()

// IDs des messages supprimés par l'automod (pour ne pas les logger 2 fois)
const automodDeleted = new Set()

// Supprime le message et prévient le membre
async function deleteMessage(client, message, reason) {
    automodDeleted.add(message.id)
    setTimeout(() => automodDeleted.delete(message.id), 10000)

    try { await message.delete() } catch (err) { }

    try {
        const warning = await message.channel.send(`${message.author}, ton message a été supprimé : ${reason}`)
        setTimeout(() => warning.delete().catch(() => { }), 5000)
    } catch (err) { }

    let Embed = new Discord.EmbedBuilder()
        .setColor("#FF00FF")
        .setTitle("🤖 Automod : message supprimé")
        .setDescription(`**Membre :** ${message.author} (\`${message.author.id}\`)\n**Salon :** ${message.channel}\n**Raison :** \`${reason}\`\n**Message :**\n\`\`\`${message.content.slice(0, 900) || "vide"}\`\`\``)
        .setTimestamp()
    await sendModLog(client, message.guild, Embed)
    logs.log(`[${new Date().toISOString()}]\t Automod : message de ${message.author.tag} supprimé (${reason})`)
}

// Mute automatique
async function muteMember(client, message, config, reason) {
    const member = message.member
    if (!member?.moderatable || member.isCommunicationDisabled()) return

    try { await member.timeout(config.spamMuteTime * 1000, `Automod : ${reason}`) } catch (err) { return }
    try { await message.author.send(`Tu as été mute du serveur ${message.guild.name} pendant ${formatDuration(config.spamMuteTime)} pour la raison suivante :\n \`\`\`Automod : ${reason}\`\`\` `) } catch (err) { }

    await addSanction(client, message.guild, {
        userID: message.author.id,
        authorID: client.user.id,
        type: "mute",
        reason: `Automod : ${reason}`,
        duration: config.spamMuteTime
    })
}

// Retourne true si le message a été sanctionné
module.exports = async (client, message) => {
    if (!message.guild || !message.member) return false

    const config = await getModConfig(client, message.guild)

    // les modos et les whitelist ne sont pas concernés
    if (message.member.permissions.has(Discord.PermissionFlagsBits.ManageMessages)) return false
    const whitelistRoles = config.whitelistRoles ? config.whitelistRoles.split(",") : []
    const whitelistChannels = config.whitelistChannels ? config.whitelistChannels.split(",") : []
    if (message.member.roles.cache.some(role => whitelistRoles.includes(role.id))) return false
    if (whitelistChannels.includes(message.channel.id) || whitelistChannels.includes(message.channel.parentId)) return false

    const content = message.content.toLowerCase()

    // mots interdits
    if (config.bannedWords) {
        const word = config.bannedWords.split(",").find(w => w && content.includes(w))
        if (word) {
            await deleteMessage(client, message, "mot interdit")
            return true
        }
    }

    // invitations Discord
    if (config.antiInvite && inviteRegex.test(message.content)) {
        await deleteMessage(client, message, "les invitations Discord sont interdites")
        return true
    }

    // liens
    if (config.antiLink && lienRegex.test(message.content)) {
        await deleteMessage(client, message, "les liens sont interdits")
        return true
    }

    // mentions de masse
    if (config.maxMentions > 0) {
        const mentions = message.mentions.users.size + message.mentions.roles.size + (message.mentions.everyone ? 1 : 0)
        if (mentions >= config.maxMentions) {
            await deleteMessage(client, message, `trop de mentions (${mentions})`)
            await muteMember(client, message, config, "mentions de masse")
            return true
        }
    }

    // anti-spam
    if (config.antiSpam) {
        const key = `${message.guild.id}-${message.author.id}`
        const now = Date.now()
        const recent = (spamCache.get(key) ?? []).filter(m => now - m.time < config.spamSeconds * 1000)
        recent.push({ time: now, messageID: message.id })
        spamCache.set(key, recent)

        if (recent.length >= config.spamMessages) {
            spamCache.delete(key)
            recent.forEach(m => automodDeleted.add(m.messageID))
            try { await message.channel.bulkDelete(recent.map(m => m.messageID)) } catch (err) { }

            await muteMember(client, message, config, "spam")

            let Embed = new Discord.EmbedBuilder()
                .setColor("#FF00FF")
                .setTitle("🤖 Automod : spam")
                .setDescription(`**Membre :** ${message.author} (\`${message.author.id}\`)\n**Salon :** ${message.channel}\n**Messages :** \`${recent.length}\` en moins de \`${config.spamSeconds}s\``)
                .setTimestamp()
            await sendModLog(client, message.guild, Embed)
            return true
        }
    }

    return false
}

module.exports.automodDeleted = automodDeleted

// nettoyage du cache anti-spam toutes les minutes
setInterval(() => {
    const now = Date.now()
    spamCache.forEach((value, key) => {
        if (value.every(m => now - m.time > 60000)) spamCache.delete(key)
    })
}, 60000)
