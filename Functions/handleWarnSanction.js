const { addSanction, formatDuration } = require('./modLog')

// Applique la sanction automatique si le membre atteint un palier de warns
// retourne un texte décrivant la sanction (ou null)
module.exports = async (client, guild, user) => {
    const warnCount = await client.db.warnList.count({
        where: {
            serverID: guild.id,
            userID: user.id
        }
    })

    const warnSanction = await client.db.warnSanction.findFirst({
        where: {
            serverID: guild.id,
            warnCount: warnCount
        }
    })
    if (!warnSanction) return null

    const member = await guild.members.fetch(user.id).catch(() => null)
    const reason = `Sanction automatique : ${warnCount} warns`

    try {
        if (warnSanction.action === "mute") {
            if (!member?.moderatable) return null
            await member.timeout(warnSanction.duration * 1000, reason)
            try { await user.send(`Tu as été mute du serveur ${guild.name} pendant ${formatDuration(warnSanction.duration)} pour la raison suivante :\n \`\`\`${reason}\`\`\` `) } catch (err) { }
        }
        if (warnSanction.action === "kick") {
            if (!member?.kickable) return null
            try { await user.send(`Tu as été kick du serveur ${guild.name} pour la raison suivante :\n \`\`\`${reason}\`\`\` `) } catch (err) { }
            await member.kick(reason)
        }
        if (warnSanction.action === "ban") {
            if (member && !member.bannable) return null
            try { await user.send(`Tu as été banni du serveur ${guild.name} pour la raison suivante :\n \`\`\`${reason}\`\`\` `) } catch (err) { }
            await guild.bans.create(user.id, { reason: reason })
        }
    } catch (err) {
        console.error("Erreur lors de la sanction automatique", err)
        return null
    }

    await addSanction(client, guild, {
        userID: user.id,
        authorID: client.user.id,
        type: warnSanction.action,
        reason: reason,
        duration: warnSanction.action === "mute" ? warnSanction.duration : null
    })

    return `${warnSanction.action}${warnSanction.action === "mute" ? ` (${formatDuration(warnSanction.duration)})` : ""}`
}
