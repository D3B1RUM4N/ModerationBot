const Discord = require('discord.js')
const ms = require('ms')
const logs = require('../../Functions/log.js')
const { formatDuration } = require('../../Functions/modLog')

module.exports = {
    name: "slowmode",
    description: "Définit le mode lent d'un salon",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "string",
            name: "temps",
            description: "Délai entre 2 messages (ex: 5s, 1m, 0 pour désactiver)",
            required: true,
            autocomplete: false
        }, {
            type: "channel",
            name: "salon",
            description: "Salon (par défaut : celui-ci)",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        let channel = args.getChannel("salon") ?? message.channel
        if (typeof channel.setRateLimitPerUser !== "function") return message.reply({ content: "Salon invalide", ephemeral: true })

        const time = args.getString("temps")
        const seconds = time === "0" ? 0 : Math.floor(ms(time) / 1000)
        if (isNaN(seconds) || seconds < 0) return message.reply({ content: "Temps invalide (ex: 5s, 1m, 0)", ephemeral: true })
        if (seconds > 21600) return message.reply({ content: "Le mode lent ne peut dépasser 6h", ephemeral: true })

        await channel.setRateLimitPerUser(seconds, `Par ${message.user.tag}`)
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a mis le slowmode de ${channel.name} à ${seconds}s`)

        return message.reply(seconds === 0 ? `Mode lent désactivé dans ${channel}` : `Mode lent de ${formatDuration(seconds)} dans ${channel}`)
    }
}
