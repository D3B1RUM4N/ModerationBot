const Discord = require('discord.js')
const logs = require('../../Functions/log.js')
const getOrCreateServer = require('../../Functions/getOrCreateServer')

module.exports = {
    name: "booster_role",
    description: "Rôle donné automatiquement aux boosters du serveur",
    permission: Discord.PermissionFlagsBits.ManageRoles,
    dm: false,
    category: "Administration",
    options: [
        {
            type: "role",
            name: "role",
            description: "Rôle à donner aux boosters (vide pour désactiver)",
            required: false
        }
    ],

    async run(client, message, args, db) {
        logs.log(`[${new Date().toISOString()}]\t ${message.user.tag} a utilisé /booster_role`);

        const role = args.getRole("role")
        await getOrCreateServer(client, message)

        if (!role) {
            await db.server.update({
                where: { serverID: message.guild.id },
                data: { boosterRoleID: null }
            })
            return message.reply("Rôle booster automatique désactivé")
        }

        const me = await message.guild.members.fetchMe()
        if (role.comparePositionTo(me.roles.highest) >= 0 || role.managed) return message.reply({ content: "Je ne peux pas donner ce role", ephemeral: true })

        await db.server.update({
            where: { serverID: message.guild.id },
            data: { boosterRoleID: role.id }
        })

        await message.deferReply()

        // on donne le rôle aux boosters actuels
        const members = await message.guild.members.fetch()
        const boosters = members.filter(member => member.premiumSince && !member.roles.cache.has(role.id))
        let count = 0
        for (const member of boosters.values()) {
            try {
                await member.roles.add(role, "Boost du serveur")
                count++
            } catch (err) { }
        }

        await message.editReply(`Rôle booster automatique : ${role}${count > 0 ? `\nDonné à ${count} booster${count > 1 ? 's' : ''} actuel${count > 1 ? 's' : ''}` : ""}`)
    }
}
