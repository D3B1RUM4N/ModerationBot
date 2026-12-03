const Discord = require('discord.js')
const { addSanction } = require('../../Functions/modLog')

module.exports = {
    name : "unban",
    description : "Unban un utilisateur",
    permission : Discord.PermissionFlagsBits.BanMembers, 
    dm : false,
    category : "Moderation",
    options : [
        {
            type : "user",
            name : "utilisateur",
            description : "Utilisateur à unban",
            required : true,
            autocomplete : false
        }, {
            type : "string",
            name : "raison",
            description : "Raison de l'unban",
            required : false,
            autocomplete : false
        }
    ],

    async run(client, message, args){

        try {

            let user = args.getUser("utilisateur")
            if(!user) return message.reply("pas d'utilisateur à unban")

            let reason = args.get("raison")?.value ?? "";
            if(!reason) reason = "Aucune raison donnée";

            if(!(await message.guild.bans.fetch()).get(user.id)) return message.reply("Cet utilisateur n'est pas ban")

            try{await user.send(`Tu as été Débanni du serveur ${message.guild.name} par ${message.user.tag} pour la raison suivante :\n \`\`\`${reason}\`\`\` `)} catch(err){}
            await message.reply(`${message.user} a débannis ${user.tag} pour la raison suivante :\n \`\`\`${reason}\`\`\` `)

            await message.guild.bans.remove(user.id, {reason : reason})

            // fin d'un éventuel tempban
            await client.db.sanction.updateMany({
                where: { serverID: message.guild.id, userID: user.id, type: "tempban", active: true },
                data: { active: false }
            })
            await addSanction(client, message.guild, { userID: user.id, authorID: message.user.id, type: "unban", reason: reason })

        }catch(err){
            console.log("membre invalide ==> catch")

            return message.reply("pas d'utilisateur à unban")
        }

    }
}
