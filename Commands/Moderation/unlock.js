const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { sendModLog } = require('../../Functions/modLog')

module.exports = {
    name: "unlock",
    description: "Déverrouille un salon",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "channel",
            name: "salon",
            description: "Salon à déverrouiller (par défaut : celui-ci)",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        let channel = args.getChannel("salon") ?? message.channel
        if (!channel.permissionOverwrites) return message.reply({ content: "Salon invalide", ephemeral: true })

        if (!channel.permissionOverwrites.cache.get(message.guild.id)?.deny.has(Discord.PermissionFlagsBits.SendMessages)) return message.reply({ content: "Ce salon n'est pas verrouillé", ephemeral: true })

        // null = on revient à la permission de la catégorie / du serveur
        await channel.permissionOverwrites.edit(message.guild.roles.everyone, {
            SendMessages: null,
            SendMessagesInThreads: null,
            CreatePublicThreads: null,
            AddReactions: null
        }, { reason: `Déverrouillé par ${message.user.tag}` })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a déverrouillé ${channel.name}`)
        await sendModLog(client, message.guild, new Discord.EmbedBuilder()
            .setColor("#00FF00")
            .setTitle("🔓 Salon déverrouillé")
            .setDescription(`**Salon :** ${channel}\n**Modérateur :** ${message.user}`)
            .setTimestamp())

        await message.reply(`🔓 ${channel} déverrouillé`)
    }
}
