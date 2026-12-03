const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { updateModConfig } = require('../../Functions/modLog')

module.exports = {
    name: "verification",
    description: "Envoie le message de vérification (bouton qui donne un rôle)",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "role",
            name: "role",
            description: "Rôle donné après la vérification",
            required: true
        }, {
            type: "string",
            name: "titre",
            description: "Titre du message",
            required: false
        }, {
            type: "string",
            name: "description",
            description: "Description du message",
            required: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /verification`);

        const role = args.getRole("role")
        if (!role) return message.reply({ content: "Role invalide", ephemeral: true })

        const me = await message.guild.members.fetchMe()
        if (role.comparePositionTo(me.roles.highest) >= 0 || role.managed) return message.reply({ content: "Je ne peux pas donner ce role", ephemeral: true })

        await updateModConfig(client, message.guild, { verifyRoleID: role.id })

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle(args.getString("titre") ?? "✅ Vérification")
            .setThumbnail(message.guild.iconURL({ dynamic: true }))
            .setDescription(args.getString("description") ?? "Lis le règlement puis clique sur le bouton pour accéder au serveur.")
            .setTimestamp()
            .setFooter({ text: client.user.username, iconURL: message.guild.iconURL({ dynamic: true }) })

        const btn = new Discord.ActionRowBuilder().addComponents(new Discord.ButtonBuilder()
            .setCustomId("verify_member")
            .setLabel("J'ai lu le règlement")
            .setStyle(Discord.ButtonStyle.Success)
            .setEmoji("✅"))

        await message.reply({ content: `Vérification configurée, rôle donné : ${role.name}`, ephemeral: true })
        await message.channel.send({ embeds: [Embed], components: [btn] })
    }
}
