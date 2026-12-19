<!-- The rules of the count, each as a sentence with its choices and numbers inline. -->
<script lang="ts">
  import Scrub from '../ds/Scrub.svelte'
  import { ballot } from '../state/ballot.svelte'
  import Choice from './Choice.svelte'
  import { seatsWord, word } from '../format'

  const s = $derived(ballot.system)
  const seats = $derived(ballot.seats)
  const held = $derived(Math.min(s.resetSeats, seats))
  const set = (p: Parameters<typeof ballot.patch>[0]) => ballot.patch(p)
  const pc = (x: number) => Math.round(x * 100)

  const CHARTER = 'The Portland charter sets this rule. Changing it takes a public vote.'
  const CODE = 'City Code 2.08.030 sets this rule. The council can change it by ordinance.'
</script>

{#snippet law(kind: 'charter' | 'code')}
  <p class="law">{kind === 'charter' ? CHARTER : CODE}</p>
{/snippet}

<ul class="list">
  <li class="rule">
    <h3>Counting method</h3>
    <p class="sent">
      Count the ballots with
      <Choice
        label="Counting method"
        value={s.method}
        onchange={(v) => set({ method: v })}
        options={[
          { value: 'stv', label: 'single transferable vote, round by round' },
          { value: 'meek', label: 'the Meek or Warren method' },
          { value: 'mcpc', label: 'the most-supported group (MCPC)' },
          { value: 'sntv', label: 'first choices only' },
        ]} />.
    </p>
    {#if s.method === 'sntv'}<p class="help">The candidates with the most first choices win. The count ignores later choices. Use this method as a comparison.</p>{/if}
  </li>

  {#if s.method === 'stv'}
    <li class="rule">
      <h3>Threshold</h3>
      <p class="sent">
        A candidate wins a seat at
        <Choice
          label="Threshold"
          value={s.quota}
          onchange={(v) => set({ quota: v })}
          options={[
            { value: 'droop', label: 'the Droop threshold (Portland)' },
            { value: 'exact', label: 'the exact Droop threshold' },
            { value: 'hare', label: 'the Hare threshold' },
            { value: 'custom', label: 'a share you set' },
          ]} />{#if s.quota === 'custom'}:
          <Scrub value={pc(s.quotaShare)} kind="percent" label="Share of all ballots needed to win" min={15} max={50} onchange={(v) => set({ quotaShare: v / 100 })} /> of all ballots{/if}.
      </p>
      <p class="help">
        {#if s.quota === 'custom'}Each voter has one vote, so three winners can each hold one-third at most. If you set a higher share, the rule for leftover seats fills some seats.
        {:else if s.quota === 'droop'}Divide the ballots by the number of seats plus one, drop any fraction, and add one. For three seats, a candidate needs just over 25%.
        {:else if s.quota === 'hare'}Divide the ballots by the number of seats. For three seats, a candidate needs one-third.
        {:else}Divide the ballots by the number of seats plus one. The result isn’t rounded.{/if}
      </p>
      {@render law('charter')}
    </li>

    <li class="rule">
      <h3>Extra votes</h3>
      <p class="sent">
        When a winner has more votes than the threshold,
        <Choice
          label="What happens to a winner’s extra votes"
          value={s.surplus}
          onchange={(v) => set({ surplus: v })}
          options={[
            { value: 'wigm', label: 'all the winner’s ballots move on' },
            { value: 'last-parcel', label: 'the last group of ballots moves on' },
            { value: 'none', label: 'no ballots move on' },
          ]} />.
        {#if s.surplus !== 'none'}
          When several candidates win at once,
          <Choice
            label="When several candidates win at once"
            value={s.surplusOrder}
            onchange={(v) => set({ surplusOrder: v })}
            options={[
              { value: 'simultaneous', label: 'all their extra votes move together' },
              { value: 'largest', label: 'the largest batch of extra votes moves first' },
            ]} />. Transfer values are
          <Choice
            label="Rounding"
            value={s.truncate ? 't' : 'e'}
            onchange={(v) => set({ truncate: v === 't' })}
            options={[
              { value: 't', label: 'cut off at four decimal places' },
              { value: 'e', label: 'not rounded' },
            ]} />.
        {/if}
      </p>
      <p class="help">
        {#if s.surplus === 'wigm'}A winner’s extra votes move to the next choice on every ballot the winner holds. Each ballot moves at a fraction of its value. Portland uses this method.
        {:else if s.surplus === 'last-parcel'}Only the last group of ballots the winner received moves on. Earlier ballots stay with the winner.
        {:else}A winner keeps all their votes. Votes above the threshold help no other candidate.{/if}
      </p>
      {@render law('code')}
    </li>

    <li class="rule">
      <h3>Removal</h3>
      <p class="sent">
        Each round, the count removes
        <Choice
          label="Who is removed"
          value={s.elimination}
          onchange={(v) => set({ elimination: v })}
          options={[
            { value: 'lowest', label: 'the candidate with the fewest votes' },
            { value: 'btr', label: 'the loser of a bottom-two runoff' },
            { value: 'borda', label: 'the candidate with the lowest ranking score' },
          ]} />.
      </p>
      {#if s.elimination === 'btr'}<p class="help">The count compares the two lowest candidates on every ballot still counting. It removes the one fewer voters prefer.</p>
      {:else if s.elimination === 'borda'}<p class="help">The count scores each candidate by how high voters rank them. It removes the candidate with the lowest score.</p>{/if}
      {@render law('charter')}
    </li>

    <li class="rule">
      <h3>Transfer value</h3>
      <p class="sent">
        After its candidate is removed, a ballot moves to its next choice at
        <Scrub value={pc(s.decay)} kind="percent" label="Value a ballot keeps when it moves" min={50} max={100} onchange={(v) => set({ decay: v / 100 })} /> of its value.
      </p>
      {#if s.decay < 1}<p class="help">The rest of the ballot’s value is discarded.</p>{/if}
      {@render law('charter')}
    </li>

    <li class="rule">
      <h3>Leftover seats</h3>
      <p class="sent">
        When as many candidates remain as open seats,
        <Choice
          label="When as many candidates remain as open seats"
          value={s.completion}
          onchange={(v) => set({ completion: v })}
          options={[
            { value: 'elect-remaining', label: 'the remaining candidates win' },
            { value: 'finisher', label: 'a separate count fills the seats' },
          ]} />.
      </p>
      <p class="help">
        {#if s.completion === 'elect-remaining'}They win even if they’re below the threshold.
        {:else}No one wins below the threshold. A separate count fills the open seats, with every ballot at full value.{/if}
      </p>
      {@render law('charter')}
    </li>

    <li class="rule">
      <h3>Held-out seats</h3>
      <p class="sent">
        A separate districtwide count fills
        <Scrub value={held} kind="number" label="Seats filled by a separate districtwide count" min={0} max={seats} onchange={(v) => set({ resetSeats: v })} /> of the {seatsWord(seats)}.
        {#if s.resetSeats > 0 || s.completion === 'finisher'}
          The separate count elects the candidate who
          <Choice
            label="How the separate count picks a winner"
            value={s.finisher}
            onchange={(v) => set({ finisher: v })}
            options={[
              { value: 'condorcet', label: 'beats every rival head to head' },
              { value: 'irv', label: 'wins an instant runoff' },
            ]} />.
        {/if}
        {#if s.resetSeats > 0 && s.resetSeats < seats}
          The threshold is set from
          <Choice
            label="Seats used to set the threshold"
            value={s.quotaBasis}
            onchange={(v) => set({ quotaBasis: v })}
            options={[
              { value: 'all', label: 'all the seats' },
              { value: 'stv', label: 'only the seats the main count fills' },
            ]} />.
        {/if}
      </p>
      <p class="help">
        {#if held === 0}The main count fills every seat.
        {:else if held >= seats}Each seat gets its own count, with every ballot at full value. A majority of voters can win every seat.
        {:else}The main count fills {word(seats - held)} of {seatsWord(seats)}. A separate count fills the rest, with every ballot at full value.{/if}
      </p>
      {@render law('charter')}
    </li>
  {/if}

  {#if s.method === 'meek'}
    <li class="rule">
      <h3>Sharing ballots</h3>
      <p class="sent">
        Each winner
        <Choice
          label="How winners share ballots"
          value={s.meekVariant}
          onchange={(v) => set({ meekVariant: v })}
          options={[
            { value: 'meek', label: 'keeps the same share of every ballot (Meek)' },
            { value: 'warren', label: 'takes the same amount from every ballot (Warren)' },
          ]} />.
      </p>
      <p class="help">
        {#if s.meekVariant === 'meek'}Each winner keeps the same share of every ballot that reaches them. The rest moves to the voter’s next choice. The threshold falls as ballots run out of choices.
        {:else}Each winner takes the same amount from every ballot that reaches them, up to what the ballot has left.{/if}
      </p>
    </li>
  {/if}

  {#if s.method === 'mcpc'}
    <li class="rule">
      <h3>Support</h3>
      <p class="sent">
        A voter supports every candidate in their top
        <Scrub value={s.consentDepth} kind="number" label="How many top choices count as support" min={1} max={6} onchange={(v) => set({ consentDepth: v })} /> choices.
      </p>
      <p class="help">One voter can support all the winners.</p>
    </li>
    <li class="rule">
      <h3>Support every winner needs</h3>
      <p class="sent">
        Every winner needs the support of
        <Scrub value={pc(s.mandate)} kind="percent" label="Share of voters who must support each winner" min={0} max={60} onchange={(v) => set({ mandate: v / 100 })} /> of all voters.
      </p>
      <p class="help">Ballot Buffet picks the group of winners that represents the most voters. If no group meets the share, Ballot Buffet lowers it to the highest share these candidates can meet and tells you.</p>
    </li>
  {/if}
</ul>

<style>
  .list { list-style: none; margin: 0; padding: 0; }
  .rule { padding: 14px 0 12px; border-top: 1px solid var(--line); }
  .rule:first-child { border-top: 0; }
  h3 { margin: 0; font-size: var(--t-md); font-weight: 600; }
  .sent { margin: 4px 0 0; font-size: var(--t-lg); line-height: 1.6; font-weight: 500; }
  .help { margin: 6px 0 0; font-size: var(--t-sm); color: var(--muted); max-width: 46em; }
  .law { margin: 4px 0 0; font-size: var(--t-xs); color: var(--muted); }
  @media (max-width: 720px) { .sent { font-size: 1.1875rem; } }
</style>
