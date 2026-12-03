const Discord = require('discord.js')
const ms = require('ms')
const logs = require('../../Functions/log.js')
const { getModConfig, updateModConfig, formatDuration } = require('../../Functions/modLog')

module.exports = {
    name: "automod",
    description: "Configuration de la modération automatique",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "string",
            name: "action",
            description: "Action à effectuer",
            required: true,
            choices: [
                { name: "Afficher la configuration", value: "status" },
                { name: "Anti-spam", value: "antispam" },
                { name: "Anti-invitations Discord", value: "anti_invitation" },
                { name: "Anti-liens", value: "anti_lien" },
                { name: "Mentions de masse", value: "mentions" },
                { name: "Ajouter un mot interdit", value: "mot_ajouter" },
                { name: "Retirer un mot interdit", value: "mot_retirer" },
                { name: "Ajouter / retirer un rôle de la whitelist", value: "whitelist_role" },
                { name: "Ajouter / retirer un salon de la whitelist", value: "whitelist_salon" }
            ]
        }, {
            type: "boolean",
            name: "actif",
            description: "[Anti-spam / invitations / liens] Activer ou désactiver",
            required: false
        }, {
            type: "number",
            name: "nombre",
            description: "[Anti-spam] Nombre de messages / [Mentions] Nombre max de mentions (0 = désactivé)",
            required: false
        }, {
            type: "number",
            name: "secondes",
            description: "[Anti-spam] En combien de secondes",
            required: false
        }, {
            type: "string",
            name: "duree_mute",
            description: "[Anti-spam / Mentions] Durée du mute (ex: 10m, 1h)",
            required: false
        }, {
            type: "string",
            name: "mot",
            description: "[Mots interdits] Le mot",
            required: false
        }, {
            type: "role",
            name: "role",
            description: "[Whitelist] Rôle ignoré par l'automod",
            required: false
        }, {
            type: "channel",
            name: "salon",
            description: "[Whitelist] Salon ou catégorie ignoré par l'automod",
            required: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /automod ${args.getString("action")}`);

        const action = args.getString("action")
        const config = await getModConfig(client, message.guild)

        const actif = args.getBoolean("actif")
        const nombre = args.getNumber("nombre")
        const secondes = args.getNumber("secondes")
        const dureeMute = args.getString("duree_mute")

        // durée du mute
        let muteTime
        if (dureeMute) {
            if (isNaN(ms(dureeMute)) || ms(dureeMute) <= 0) return message.reply({ content: "Durée invalide (ex: 10m, 1h)", ephemeral: true })
            if (ms(dureeMute) > 2419200000) return message.reply({ content: "Le mute ne peut durer plus de 28 jours", ephemeral: true })
            muteTime = Math.floor(ms(dureeMute) / 1000)
        }

        if (action === "status") {
            const whitelistRoles = config.whitelistRoles ? config.whitelistRoles.split(",").map(id => `<@&${id}>`).join(" ") : "aucun"
            const whitelistChannels = config.whitelistChannels ? config.whitelistChannels.split(",").map(id => `<#${id}>`).join(" ") : "aucun"

            let Embed = new Discord.EmbedBuilder()
                .setColor(client.color)
                .setTitle("🤖 Configuration de l'automod")
                .setThumbnail(message.guild.iconURL({ dynamic: true }))
                .addFields(
                    { name: "Salon de logs", value: config.logChannelID ? `<#${config.logChannelID}>` : "aucun (`/log_channel`)" },
                    { name: "Anti-spam", value: config.antiSpam ? `✅ ${config.spamMessages} messages en ${config.spamSeconds}s -> mute ${formatDuration(config.spamMuteTime)}` : "❌" },
                    { name: "Anti-invitations", value: config.antiInvite ? "✅" : "❌", inline: true },
                    { name: "Anti-liens", value: config.antiLink ? "✅" : "❌", inline: true },
                    { name: "Mentions de masse", value: config.maxMentions > 0 ? `✅ ${config.maxMentions} mentions max` : "❌", inline: true },
                    { name: "Mots interdits", value: config.bannedWords ? `||${config.bannedWords.split(",").join(", ")}||`.slice(0, 1024) : "aucun" },
                    { name: "Rôles ignorés", value: whitelistRoles.slice(0, 1024) },
                    { name: "Salons ignorés", value: whitelistChannels.slice(0, 1024) }
                )
                .setTimestamp()
                .setFooter({ text: "Les membres avec la permission Gérer les messages sont toujours ignorés" })
            return message.reply({ embeds: [Embed], ephemeral: true })
        }

        if (action === "antispam") {
            if (actif === null && !nombre && !secondes && !muteTime) return message.reply({ content: "Précise au moins `actif`, `nombre`, `secondes` ou `duree_mute`", ephemeral: true })
            if (nombre !== null && (nombre < 2 || nombre > 50)) return message.reply({ content: "Le nombre de messages doit être entre 2 et 50", ephemeral: true })
            if (secondes !== null && (secondes < 1 || secondes > 60)) return message.reply({ content: "Le nombre de secondes doit être entre 1 et 60", ephemeral: true })

            let data = {}
            if (actif !== null) data.antiSpam = actif
            if (nombre) data.spamMessages = Math.floor(nombre)
            if (secondes) data.spamSeconds = Math.floor(secondes)
            if (muteTime) data.spamMuteTime = muteTime
            const newConfig = await updateModConfig(client, message.guild, data)

            return message.reply(`Anti-spam ${newConfig.antiSpam ? "activé" : "désactivé"} : ${newConfig.spamMessages} messages en ${newConfig.spamSeconds}s -> mute ${formatDuration(newConfig.spamMuteTime)}`)
        }

        if (action === "anti_invitation" || action === "anti_lien") {
            if (actif === null) return message.reply({ content: "Précise l'option `actif`", ephemeral: true })
            await updateModConfig(client, message.guild, action === "anti_invitation" ? { antiInvite: actif } : { antiLink: actif })
            return message.reply(`${action === "anti_invitation" ? "Anti-invitations" : "Anti-liens"} ${actif ? "activé" : "désactivé"}`)
        }

        if (action === "mentions") {
            if (nombre === null) return message.reply({ content: "Précise l'option `nombre` (0 pour désactiver)", ephemeral: true })
            if (nombre < 0 || nombre > 50) return message.reply({ content: "Le nombre doit être entre 0 et 50", ephemeral: true })

            let data = { maxMentions: Math.floor(nombre) }
            if (muteTime) data.spamMuteTime = muteTime
            await updateModConfig(client, message.guild, data)
            return message.reply(nombre > 0 ? `Mentions de masse : suppression et mute à partir de ${Math.floor(nombre)} mentions` : "Limite de mentions désactivée")
        }

        if (action === "mot_ajouter" || action === "mot_retirer") {
            const mot = args.getString("mot")?.toLowerCase().replace(/,/g, "").trim()
            if (!mot) return message.reply({ content: "Précise l'option `mot`", ephemeral: true })

            let words = config.bannedWords ? config.bannedWords.split(",") : []
            if (action === "mot_ajouter") {
                if (words.includes(mot)) return message.reply({ content: "Ce mot est déjà interdit", ephemeral: true })
                words.push(mot)
            } else {
                if (!words.includes(mot)) return message.reply({ content: "Ce mot n'est pas dans la liste", ephemeral: true })
                words = words.filter(w => w !== mot)
            }

            await updateModConfig(client, message.guild, { bannedWords: words.length > 0 ? words.join(",") : null })
            return message.reply({ content: `Mot ||${mot}|| ${action === "mot_ajouter" ? "ajouté à" : "retiré de"} la liste (${words.length} mot${words.length > 1 ? 's' : ''})`, ephemeral: true })
        }

        if (action === "whitelist_role" || action === "whitelist_salon") {
            const target = action === "whitelist_role" ? args.getRole("role") : args.getChannel("salon")
            if (!target) return message.reply({ content: `Précise l'option \`${action === "whitelist_role" ? "role" : "salon"}\``, ephemeral: true })

            const field = action === "whitelist_role" ? "whitelistRoles" : "whitelistChannels"
            let list = config[field] ? config[field].split(",") : []
            const removed = list.includes(target.id)
            list = removed ? list.filter(id => id !== target.id) : [...list, target.id]

            await updateModConfig(client, message.guild, { [field]: list.length > 0 ? list.join(",") : null })
            return message.reply(`${target} ${removed ? "retiré de" : "ajouté à"} la whitelist de l'automod`)
        }
    }
}
