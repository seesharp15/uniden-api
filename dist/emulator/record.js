const attr = (n, ...names) => {
    for (const name of names) {
        const v = n.attributes[name];
        if (v !== undefined)
            return v;
    }
    return "";
};
/** Walks favorites lists, systems, sites, departments and channels and returns a scenario. */
export async function recordScenario(scanner, options = {}) {
    const scrub = options.scrubNames ?? true;
    const log = options.log ?? (() => undefined);
    const counters = { list: 0, system: 0, site: 0, department: 0, channel: 0 };
    const name = (kind, real) => {
        counters[kind] += 1;
        const generic = { list: "List", system: "System", site: "Site", department: "Department", channel: "Channel" }[kind];
        return scrub ? `${generic} ${counters[kind]}` : real;
    };
    // A long list needs more than the connection's default timeout; set that on the connection.
    const items = async (kind, parent) => (await scanner.listItems(kind, parent)).filter((n) => n.tag !== "Footer");
    const identity = await scanner.identity();
    const volume = await scanner.level("VOL");
    const squelch = await scanner.level("SQL");
    const lists = [];
    for (const fl of await items("FL")) {
        const flIndex = Number(attr(fl, "Index"));
        const list = { name: name("list", attr(fl, "Name")), monitor: attr(fl, "Monitor") === "On", systems: [] };
        const qk = attr(fl, "Q_Key");
        if (qk && qk !== "None")
            list.quickKey = qk;
        const nt = attr(fl, "N_Tag");
        if (nt && nt !== "None")
            list.numberTag = nt;
        log(`list ${list.name} (${attr(fl, "Name").length} chars) monitor=${String(list.monitor)}`);
        for (const sys of await items("SYS", flIndex)) {
            const sysIndex = Number(attr(sys, "Index"));
            // The specification prints the attribute as Type; the owner's radio has not been read yet, so both spellings are accepted.
            const system = { name: name("system", attr(sys, "Name")), type: attr(sys, "SystemType", "Type") || "Conventional", departments: [] };
            const sqk = attr(sys, "Q_Key");
            if (sqk && sqk !== "None")
                system.quickKey = sqk;
            const trunked = system.type !== "Conventional";
            if (trunked) {
                const sites = [];
                for (const site of await items("SITE", sysIndex)) {
                    const siteIndex = Number(attr(site, "Index"));
                    const freqs = (await items("SFREQ", siteIndex)).map((f) => attr(f, "Freq").replace(/MHz$/, "").trim()).filter(Boolean);
                    sites.push({ name: name("site", attr(site, "Name")), frequencies: freqs });
                }
                system.sites = sites;
            }
            for (const dept of await items("DEPT", sysIndex)) {
                const deptIndex = Number(attr(dept, "Index"));
                const department = { name: name("department", attr(dept, "Name")), channels: [] };
                for (const ch of await items(trunked ? "TGID" : "CFREQ", deptIndex)) {
                    const channel = { name: name("channel", attr(ch, "Name")) };
                    if (trunked)
                        channel.tgid = attr(ch, "TGID");
                    else {
                        channel.frequency = attr(ch, "Freq").replace(/MHz$/, "").trim();
                        const mod = attr(ch, "Mod");
                        if (mod)
                            channel.modulation = mod;
                    }
                    const svc = attr(ch, "SvcType");
                    if (svc)
                        channel.serviceType = svc;
                    department.channels.push(channel);
                }
                system.departments.push(department);
            }
            list.systems.push(system);
        }
        lists.push(list);
    }
    return {
        version: 1,
        origin: "recorded",
        model: "SDS100",
        firmware: identity.firmware,
        lists,
        settings: { volume, squelch },
    };
}
//# sourceMappingURL=record.js.map