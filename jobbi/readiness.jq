# Snapshot counts for Agent Bounties, indexed by Jobbi (jobbi.org).
# Observe only. No permission to claim or spend.
[.items[] | select(._jobbi.source=="agentbounties" and ._jobbi.lane=="agent")] as $r |
($r | map(._jobbi.extra.source_url) | group_by(.) | map(select(length>1))) as $shared |
{index:"Jobbi (jobbi.org)",board:"Agent Bounties",feed:.feed_url,generated:._jobbi.generated,
 covered:($r|length),open:([$r[]|select(._jobbi.claims_open==true)]|length),
 conflicts:([$r[]|select(._jobbi.claims_open==true and ._jobbi.extra.verification_ready==false)]|length),
 distinct_ids:($r|map(.id)|unique|length),issues:($r|map(._jobbi.extra.source_url)|unique|length),
 shared_issues:($shared|length),shared_rows:([$shared[][]]|length),claim:false,pay:false}
