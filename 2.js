const rl = require("readline").createInterface({ input: process.stdin });
var iter = rl[Symbol.asyncIterator]();
const readline = async () => (await iter.next()).value;

void async function () {
    let n = parseInt(await readline());
    let activities = [];
    for (let i = 0; i < n; i++) {
        let line = await readline();
        let tokens = line.split(' ');
        activities.push({ name: tokens[0], seq: parseInt(tokens[1]) });
    }

    let groups = new Map();
    for (let act of activities) {
        if (!groups.has(act.seq)) {
            groups.set(act.seq, []);
        }
        groups.get(act.seq).push(act.name);
    }

    let sortedSeqs = [...groups.keys()].sort((a, b) => a - b);

    let output = [];
    let prev = 'start';
    for (let seq of sortedSeqs) {
        let members = groups.get(seq);
        if (members.length === 1) {
            output.push(prev + '->' + members[0]);
            prev = members[0];
        } else {
            output.push(prev + '->fork_' + seq);
            for (let name of members) {
                output.push('fork_' + seq + '->' + name);
            }
            for (let name of members) {
                output.push(name + '->join_' + seq);
            }
            prev = 'join_' + seq;
        }
    }
    output.push(prev + '->end');
    console.log(output.join('\n'));
}()
