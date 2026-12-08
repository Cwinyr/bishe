const rl = require("readline").createInterface({ input: process.stdin });
var iter = rl[Symbol.asyncIterator]();
const readline = async () => (await iter.next()).value;

void async function () {
    let input = '';
    while (line = await readline()) {
        input += line;
    }
    const data = JSON.parse(input);
    const sources = data.sources;
    const queryDate = data.queryDate;

    function addDays(dateStr, days) {
        const d = new Date(dateStr + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + days);
        return d.toISOString().slice(0, 10);
    }

    const codeMap = new Map();
    for (const s of sources) {
        if (!codeMap.has(s.code)) codeMap.set(s.code, []);
        codeMap.get(s.code).push({ start: s.start, end: s.end });
    }

    function mergeIntervals(intervals) {
        if (intervals.length === 0) return [];
        intervals.sort((a, b) => a.start.localeCompare(b.start));
        const merged = [{ start: intervals[0].start, end: intervals[0].end }];
        for (let i = 1; i < intervals.length; i++) {
            const last = merged[merged.length - 1];
            const curr = intervals[i];
            const lastEndNext = addDays(last.end, 1);
            if (curr.start <= lastEndNext) {
                if (curr.end > last.end) last.end = curr.end;
            } else {
                merged.push({ start: curr.start, end: curr.end });
            }
        }
        return merged;
    }

    const mergedMap = new Map();
    for (const [code, intervals] of codeMap) {
        mergedMap.set(code, mergeIntervals(intervals));
    }

    const codes = [...mergedMap.keys()].sort();
    for (const code of codes) {
        const intervals = mergedMap.get(code);
        const parts = intervals.map(i => `[${i.start},${i.end}]`).join(',');
        console.log(`${code}:[${parts}]`);
    }

    const result = [];
    for (const code of codes) {
        const intervals = mergedMap.get(code);
        let found = false;
        for (const iv of intervals) {
            if (queryDate >= iv.start && queryDate <= iv.end) {
                found = true;
                break;
            }
        }
        if (found) {
            result.push(code);
        } else {
            let bestEnd = null;
            for (const iv of intervals) {
                if (iv.end < queryDate) {
                    if (bestEnd === null || iv.end > bestEnd) bestEnd = iv.end;
                }
            }
            if (bestEnd !== null) result.push(code);
        }
    }

    console.log(result.length === 0 ? 'null' : result.join(','));
}()
