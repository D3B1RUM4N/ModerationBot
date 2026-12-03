const Discord = require('discord.js')


module.exports = {
    name: "warnlist",
    description: "Affiche la liste des warns d'un membre",
    permission: Discord.PermissionFlagsBits.ManageMessages,
    dm: false,
    category: "Moderation",

    options: [
        {
            type: "user",
            name: "membre",
            description: "le membre à surveiller",
            required: true,
            autocomplete: false

        }, 
    ],

    async run(client, message, args, db) {
        let user = args.getUser('membre')
        if (!user) return message.reply("Membre invalide")

        const warnliste = await db.warnList.findMany({
            where : {
                serverID: message.guild.id,
                userID: user.id
            },
            orderBy: { dateWarn: "desc" }
        })
        if (warnliste.length === 0) return message.reply("Ce membre n'a pas de warn")

        let embed = new Discord.EmbedBuilder()
            .setTitle(`Liste des warns de ${user.tag}`)
            .setColor(client.color)
            .setTimestamp()
            .setFooter({ text: client.user.tag, iconURL: client.user.displayAvatarURL() })
            .setThumbnail(user.displayAvatarURL())
            .setDescription(`Ce membre a été warn ${warnliste.length} fois${warnliste.length > 25 ? " (25 plus récents)" : ""}`)
        for (let warn of warnliste.slice(0, 25)) {
            embed.addFields({ name: `Warn ID : ${warn.warnID}`, value: `Raison : ${warn.reason ?? "Aucune raison fournie"}\nPar : <@${warn.authorID}>\nWarn le : <t:${Math.floor(warn.dateWarn.getTime() / 1000)}:f>` })
        }
        message.reply({ embeds: [embed] })
    }
}
