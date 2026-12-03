const Discord = require('discord.js')
const loadSlashCommands = require('../loader/loadSlashCommands')

const loadDatabase = require('../loader/loadDatabase')

const logs = require('../Functions/log')

const { initScheduler } = require('../Functions/eventScheduler.js');
const { initBirthdayScheduler } = require('../Functions/birthdayScheduler.js');
const { initTempbanScheduler } = require('../Functions/tempbanScheduler.js');


module.exports = async client => {

    client.db = await loadDatabase()

    await loadSlashCommands(client)

    client.user.setPresence({
        activities: [{
            status: 'dnd',
            name: `/Help -> Liste des commandes`,
            type: Discord.ActivityType.Watching,
            url: 'https://discord.gg/acPCHR5Yqu'
        }],
    });

    // pour mise en place d'evenements régulié
    initScheduler(client, client.db);
    // Dans ton module.exports (ready event) :
    initBirthdayScheduler(client, client.db);
    // fin des tempban
    initTempbanScheduler(client, client.db);


    console.log(`${client.user.tag} est bien en ligne !`)
    logs.log(`${client.user.tag} est bien en ligne !`)
    console.log(`done`)
}
