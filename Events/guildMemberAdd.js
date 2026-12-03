const Discord = require('discord.js')
const { sendModLog } = require('../Functions/modLog')
const handleAntiRaid = require('../Functions/handleAntiRaid')

module.exports = async (client, member) => {
    // anti-raid (membre kick -> on s'arrête là)
    if (await handleAntiRaid(client, member)) return

    // log d'arrivée
    const ageDays = Math.floor((Date.now() - member.user.createdTimestamp) / 86400000)
    let LogEmbed = new Discord.EmbedBuilder()
        .setColor("#00FF00")
        .setTitle("📥 Arrivée")
        .setThumbnail(member.user.displayAvatarURL())
        .setDescription(`**Membre :** ${member} (\`${member.id}\`)\n**Compte créé :** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>${ageDays < 7 ? " ⚠️ compte récent" : ""}\n**Membres :** \`${member.guild.memberCount}\``)
        .setTimestamp()
    await sendModLog(client, member.guild, LogEmbed)

    const channel = await fetchChannel(client, member);
    const role = await fetchRole(client, member);

    if (role) {
        member.roles.add(role).catch(err => console.log(err));
    }

    if (!channel) {
        return;
    }

    let Embed = new Discord.EmbedBuilder()
        .setTitle(`Bienvenue sur le serveur ${member.user.username} !`)
        .setDescription(`Bienvenue sur le serveur ${member.guild.name} !`)
        .setColor(client.color)
        .setTimestamp()
        .setThumbnail(member.user.displayAvatarURL())

    channel.send({ embeds: [Embed] });
    //await message.reply({embeds : [Embed]});
}

// function to fetch channel
async function fetchChannel(client, member) {
    try {
        const channelID = await client.db.welcome.findFirst({
            where: {
                serverID: member.guild.id.toString()
            }
        })
        const channel = await client.channels.fetch(channelID.channelID);
        return channel;
    } catch (err) {
        //console.log(err);
    }
}

// function to fetch role
async function fetchRole(client, member) {
    try {
        const roleID = await client.db.role.findFirst({
            where: {
                serverID: member.guild.id.toString()
            }
        })
        const role = await member.guild.roles.fetch(roleID.roleID);
        return role;
    } catch (err) {
        //console.log(err);
    }
}
