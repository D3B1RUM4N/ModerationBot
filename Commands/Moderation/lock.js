const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { sendModLog } = require('../../Functions/modLog')

module.exports = {
    name: "lock",
    description: "Verrouille un salon (plus personne ne peut écrire)",
    permission: Discord.PermissionFlagsBits.ManageChannels,
    dm: false,
    category: "Moderation",
    options: [
        {
            type: "channel",
            name: "salon",
            description: "Salon à verrouiller (par défaut : celui-ci)",
            required: false,
            autocomplete: false
        }, {
            type: "string",
            name: "raison",
            description: "Raison du verrouillage",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        let channel = args.getChannel("salon") ?? message.channel
        if (!channel.permissionOverwrites) return message.reply({ content: "Salon invalide", ephemeral: true })
        const reason = args.getString("raison") ?? "Aucune raison donnée"

        if (channel.permissionOverwrites.cache.get(message.guild.id)?.deny.has(Discord.PermissionFlagsBits.SendMessages)) return message.reply({ content: "Ce salon est déjà verrouillé", ephemeral: true })

        await channel.permissionOverwrites.edit(message.guild.roles.everyone, {
            SendMessages: false,
            SendMessagesInThreads: false,
            CreatePublicThreads: false,
            AddReactions: false
        }, { reason: `${message.user.tag} : ${reason}` })

        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a verrouillé ${channel.name}`)
        await sendModLog(client, message.guild, new Discord.EmbedBuilder()
            .setColor("#FF0000")
            .setTitle("🔒 Salon verrouillé")
            .setDescription(`**Salon :** ${channel}\n**Modérateur :** ${message.user}\n**Raison :** \`${reason}\``)
            .setTimestamp())

        if (channel.id !== message.channel.id) await message.reply(`${channel} verrouillé`)
        else await message.reply(`🔒 Salon verrouillé par ${message.user} : \`${reason}\``)
        if (channel.id !== message.channel.id && channel.isTextBased()) await channel.send(`🔒 Salon verrouillé : \`${reason}\``).catch(() => { })
    }
}
