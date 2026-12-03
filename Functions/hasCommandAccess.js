const config = require('../config.js')

// Vérifie si un membre a accès à une commande (utilisé par le /help)
module.exports = (command, user, member) => {
    if (command.category === "Owner") return user.id === config.ownerID
    if (!command.permission || command.permission === "Aucune") return true
    if (!member) return false // en MP : uniquement les commandes sans permission
    return member.permissions.has(command.permission)
}
