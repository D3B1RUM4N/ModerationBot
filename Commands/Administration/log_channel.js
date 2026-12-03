const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { updateModConfig } = require('../../Functions/modLog')

module.exports = {
    name: "log_channel",
    description: "Définit le salon des logs de modération",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "channel",
            name: "salon",
            description: "Salon des logs (vide pour désactiver)",
            required: false,
            autocomplete: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /log_channel`);

        let channel = args.getChannel("salon")
        if (channel && !channel.isTextBased()) return message.reply({ content: "Le salon doit être un salon textuel", ephemeral: true })

        await updateModConfig(client, message.guild, { logChannelID: channel?.id ?? null })

        if (!channel) return message.reply("Logs de modération désactivés")

        await message.reply(`Logs de modération envoyés dans ${channel}`)

        const embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle('📋 Logs de modération')
            .setDescription('Ce salon recevra les logs de modération : sanctions, messages supprimés et modifiés, arrivées, départs, rôles, automod et anti-raid.')
            .setTimestamp();
        try { await channel.send({ embeds: [embed] }) } catch (err) { await message.followUp({ content: "⚠️ Je ne peux pas écrire dans ce salon", ephemeral: true }) }
    }
}
