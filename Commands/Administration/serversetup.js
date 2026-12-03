const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const getOrCreateServer = require('../../Functions/getOrCreateServer')
const { getModConfig } = require('../../Functions/modLog')

// Permissions dont le bot a besoin pour tout faire fonctionner
const botPermissions = {
    ManageRoles: "Gérer les rôles",
    ManageChannels: "Gérer les salons",
    KickMembers: "Expulser des membres",
    BanMembers: "Bannir des membres",
    ModerateMembers: "Exclure temporairement des membres",
    ManageMessages: "Gérer les messages",
    ViewChannel: "Voir les salons",
    SendMessages: "Envoyer des messages",
    EmbedLinks: "Intégrer des liens",
    AttachFiles: "Joindre des fichiers",
    ReadMessageHistory: "Voir les anciens messages"
}

module.exports = {
    name: "serversetup",
    description: "Guide des commandes à mettre en place sur un nouveau serveur",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /serversetup`);

        await message.deferReply({ ephemeral: true })

        const guild = message.guild
        const server = await getOrCreateServer(client, message)
        const config = await getModConfig(client, guild)

        const welcome = await db.welcome.findFirst({ where: { serverID: guild.id } })
        const welcomeRole = await db.role.findFirst({ where: { serverID: guild.id } })
        const tickets = await db.ticket.count({ where: { serverID: guild.id } })
        const warnSanctions = await db.warnSanction.count({ where: { serverID: guild.id } })
        const banChannels = await db.banChannel.count({ where: { serverID: guild.id } })
        const birthday = await db.serverBirthdayConfig.findUnique({ where: { serverID: guild.id } })

        const ok = value => value ? "✅" : "❌"
        const automodActive = config.antiSpam || config.antiInvite || config.antiLink || config.maxMentions > 0 || !!config.bannedWords

        // étapes : [fait ?, titre, commande(s), explication]
        const steps = [
            [!!config.logChannelID, "Logs de modération", "/log_channel", "À faire en premier : toutes les sanctions, messages supprimés, arrivées, départs, automod et anti-raid y seront envoyés. Mets ce salon en privé pour le staff."],
            [!!welcome, "Message de bienvenue", "/welcome_channel", "Salon où le bot souhaite la bienvenue aux nouveaux membres."],
            [!!welcomeRole, "Rôle automatique", "/welcome_role", "Rôle donné à chaque nouveau membre. Si tu utilises la vérification, ne donne pas ici le rôle qui ouvre l'accès au serveur."],
            [!!config.verifyRoleID, "Vérification", "/verification", "À lancer dans ton salon règlement : un bouton donne l'accès au serveur une fois le règlement lu."],
            [automodActive, "Automod", "/automod", "Active au minimum l'anti-spam et l'anti-invitations. `/automod action:Afficher la configuration` pour voir l'état."],
            [config.antiRaid || config.minAccountAge > 0, "Anti-raid", "/antiraid", "Kick les arrivées massives. Un âge minimum de compte (ex : 3 jours) bloque la plupart des bots."],
            [warnSanctions > 0, "Sanctions automatiques", "/warn_sanction", "Paliers de warns, par exemple mute 1h à 3 warns, kick à 4, ban à 5."],
            [banChannels > 0, "Salon piège anti-spammeurs", "/ban_channel", "Salon où toute personne qui écrit est bannie : très efficace contre les bots de spam."],
            [tickets > 0, "Tickets", "/ticket", "À lancer dans le salon support avec le rôle staff, une catégorie et un salon de logs. `/ticket_message` pour personnaliser le message d'accueil."],
            [!!server.boosterRoleID, "Rôle booster", "/booster_role", "Rôle donné automatiquement aux membres qui boostent le serveur."]
        ]

        const done = steps.filter(step => step[0]).length

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle(`🛠️ Mise en place de ${guild.name}`)
            .setThumbnail(guild.iconURL({ dynamic: true }))
            .setDescription(`Voici les commandes à configurer au lancement du serveur, dans l'ordre conseillé.\n**Progression : ${done}/${steps.length}**`)
            .setTimestamp()
            .setFooter({ text: client.user.username, iconURL: client.user.displayAvatarURL({ dynamic: true }) })

        steps.forEach((step, i) => {
            Embed.addFields({
                name: `${ok(step[0])} ${i + 1}. ${step[1]} - \`${step[2]}\``,
                value: step[3]
            })
        })

        Embed.addFields({
            name: "➕ Optionnel",
            value: `${ok(server.enable_xp)} \`/enable_xp\` : système d'XP et de niveaux\n${ok(birthday?.enabled)} \`/setup_birthday\` : annonces d'anniversaires\n• \`/event\` : événements récurrents (réunions, BK...)`
        })

        // permissions manquantes du bot
        const me = await guild.members.fetchMe()
        const missing = me.permissions.has(Discord.PermissionFlagsBits.Administrator)
            ? []
            : Object.keys(botPermissions).filter(perm => !me.permissions.has(Discord.PermissionFlagsBits[perm]))

        Embed.addFields({
            name: missing.length > 0 ? "⚠️ Permissions manquantes du bot" : "✅ Permissions du bot",
            value: missing.length > 0
                ? `${missing.map(perm => `• ${botPermissions[perm]}`).join("\n")}\n\nPense aussi à placer mon rôle **au-dessus** des rôles que je dois gérer.`
                : `Tout est bon. Pense à placer mon rôle **au-dessus** des rôles que je dois gérer (${me.roles.highest}).`
        })

        await message.editReply({ embeds: [Embed] })
    }
}
