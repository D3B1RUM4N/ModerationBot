const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const { updateModConfig } = require('../../Functions/modLog')

module.exports = {
    name: "antiraid",
    description: "Configuration de l'anti-raid",
    permission: Discord.PermissionFlagsBits.ManageGuild,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "boolean",
            name: "actif",
            description: "Activer ou désactiver la détection des arrivées massives",
            required: true
        }, {
            type: "number",
            name: "arrivees",
            description: "Nombre d'arrivées pour déclencher l'anti-raid (défaut : 10)",
            required: false
        }, {
            type: "number",
            name: "secondes",
            description: "En combien de secondes (défaut : 10)",
            required: false
        }, {
            type: "number",
            name: "age_compte",
            description: "Âge minimum du compte en jours pour rejoindre (0 = désactivé)",
            required: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /antiraid`);

        const actif = args.getBoolean("actif")
        const arrivees = args.getNumber("arrivees")
        const secondes = args.getNumber("secondes")
        const ageCompte = args.getNumber("age_compte")

        if (arrivees !== null && (arrivees < 3 || arrivees > 100)) return message.reply({ content: "Le nombre d'arrivées doit être entre 3 et 100", ephemeral: true })
        if (secondes !== null && (secondes < 1 || secondes > 300)) return message.reply({ content: "Le nombre de secondes doit être entre 1 et 300", ephemeral: true })
        if (ageCompte !== null && (ageCompte < 0 || ageCompte > 365)) return message.reply({ content: "L'âge du compte doit être entre 0 et 365 jours", ephemeral: true })

        let data = { antiRaid: actif }
        if (arrivees) data.raidJoins = Math.floor(arrivees)
        if (secondes) data.raidSeconds = Math.floor(secondes)
        if (ageCompte !== null) data.minAccountAge = Math.floor(ageCompte)

        const config = await updateModConfig(client, message.guild, data)

        let Embed = new Discord.EmbedBuilder()
            .setColor(client.color)
            .setTitle("🛡️ Anti-raid")
            .setDescription(`**Arrivées massives :** ${config.antiRaid ? `✅ ${config.raidJoins} arrivées en ${config.raidSeconds}s -> kick + mode raid 5 minutes` : "❌"}\n**Âge minimum du compte :** ${config.minAccountAge > 0 ? `✅ ${config.minAccountAge} jour${config.minAccountAge > 1 ? 's' : ''}` : "❌"}`)
            .setTimestamp()

        return message.reply({ embeds: [Embed] })
    }
}
