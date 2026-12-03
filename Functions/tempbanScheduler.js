const cron = require('node-cron');
const logs = require('./log.js');
const { sendSanctionLog } = require('./modLog');

// Vérifie toutes les minutes les tempban terminés
function initTempbanScheduler(client, db) {
    cron.schedule('* * * * *', async () => {
        try {
            const tempbans = await db.sanction.findMany({
                where: {
                    type: "tempban",
                    active: true,
                    dateEnd: { lte: new Date() }
                }
            });

            for (const tempban of tempbans) {
                await db.sanction.update({
                    where: { sanctionID: tempban.sanctionID },
                    data: { active: false }
                });

                const guild = client.guilds.cache.get(tempban.serverID);
                if (!guild) continue;

                try {
                    await guild.bans.remove(tempban.userID, "Fin du tempban");
                } catch (err) {
                    continue; // déjà débanni
                }

                await sendSanctionLog(client, guild, {
                    userID: tempban.userID,
                    authorID: client.user.id,
                    type: "unban",
                    reason: "Fin du tempban"
                });
                logs.log(`[${new Date().toISOString()}]\t Fin du tempban de ${tempban.userID} sur ${guild.name}`);
            }
        } catch (error) {
            console.error("Erreur dans le scheduler des tempban :", error);
        }
    });

    console.log("Scheduler des tempban lancé");
}

module.exports = { initTempbanScheduler };
