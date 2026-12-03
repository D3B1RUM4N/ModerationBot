const logs = require('./log.js')
const { getModConfig } = require('./modLog')

// Bouton "verify_member" : donne le rôle de vérification
module.exports = async (client, interaction) => {
    const config = await getModConfig(client, interaction.guild)
    if (!config.verifyRoleID) return interaction.reply({ content: "La vérification n'est pas configurée", ephemeral: true })

    const role = interaction.guild.roles.cache.get(config.verifyRoleID)
    if (!role) return interaction.reply({ content: "Le rôle de vérification n'existe plus, préviens un administrateur", ephemeral: true })

    if (interaction.member.roles.cache.has(role.id)) return interaction.reply({ content: "Tu es déjà vérifié", ephemeral: true })

    try {
        await interaction.member.roles.add(role, "Vérification")
    } catch (err) {
        return interaction.reply({ content: "Je ne peux pas te donner le rôle, préviens un administrateur", ephemeral: true })
    }

    logs.log(`[${new Date().toISOString()}]\t ${interaction.user.tag} s'est vérifié sur ${interaction.guild.name}`)
    await interaction.reply({ content: `✅ Tu es vérifié, bienvenue sur ${interaction.guild.name} !`, ephemeral: true })
}
