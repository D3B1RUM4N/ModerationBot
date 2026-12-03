const Discord = require('discord.js')
const ms = require('ms')
const logs = require('../../Functions/log')
const { addSanction, formatDuration } = require('../../Functions/modLog')

module.exports = {
    name: "tempban",
    description: "Ban un utilisateur pour une durée",
    permission: Discord.PermissionFlagsBits.BanMembers,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "user",
            name: "membre",
            description: "Membre à ban",
            required: true,
            autocomplete: false
        }, {
            type: "string",
            name: "temps",
            description: "Durée du ban (ex: 1h, 1d, 7d)",
            required: true,
            autocomplete: false
        }, {
            type: "string",
            name: "raison",
            description: "Raison du ban",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /tempban dans le canal ${message.channel.name}`);

        let user = args.getUser("membre")
        if (!user) return message.reply("Membre invalide")
        let member = message.guild.members.cache.get(user.id)

        let time = args.getString("temps")
        if (!time || isNaN(ms(time)) || ms(time) <= 0) return message.reply("Temps invalide")
        if (ms(time) > ms("365d")) return message.reply("Le tempban ne peut durer plus d'un an")
        const duration = Math.floor(ms(time) / 1000)

        let reason = args.getString("raison") ?? "Aucune raison donnée"

        if (message.user.id === user.id) return message.reply("Essaie pas de t'auto-ban")
        if ((await message.guild.fetchOwner()).id === user.id) return message.reply("Tu ne peux pas ban le propriétaire du serveur")
        if (member && !member.bannable) return message.reply("Je ne peux pas ban ce membre")
        if (member && message.member.roles.highest.comparePositionTo(member.roles.highest) <= 0) return message.reply("Tu ne peux pas ban ce membre")
        if (await message.guild.bans.fetch(user.id).catch(() => null)) return message.reply("Ce membre est déjà ban")

        try { await user.send(`Tu as été banni du serveur ${message.guild.name} par ${message.user.tag} pendant ${formatDuration(duration)} pour la raison suivante :\n \`\`\`${reason}\`\`\` `) } catch (err) { }

        await message.guild.bans.create(user.id, { reason: reason })
        await addSanction(client, message.guild, { userID: user.id, authorID: message.user.id, type: "tempban", reason: reason, duration: duration })

        await message.reply(`${message.user} a banni ${user.tag} pendant ${formatDuration(duration)} pour la raison suivante :\n \`\`\`${reason}\`\`\` `)
    }
}
