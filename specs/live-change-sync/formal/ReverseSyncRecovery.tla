---- MODULE ReverseSyncRecovery ----
EXTENDS FiniteSets

CONSTANTS Tokens, Writers, Unlocked, CheckWebPreimage

VARIABLES graph, web, lockOwner, jobs, overwritten

vars == <<graph, web, lockOwner, jobs, overwritten>>
Projection(g) == [kind |-> "generated", tokens |-> g]
Empty == [kind |-> "empty", tokens |-> {}]
Foreign == [kind |-> "foreign", tokens |-> {}]
Graphs == SUBSET Tokens
WebFiles == {Projection(g) : g \in Graphs} \cup {Empty, Foreign}
Phases == {"idle", "prepared", "graph-written", "web-written", "interrupted", "complete"}

Init ==
    /\ graph = {}
    /\ web \in {Projection({}), Empty}
    /\ lockOwner = Unlocked
    /\ jobs = [w \in Writers |-> [phase |-> "idle", before |-> {}, after |-> {}, beforeWeb |-> Empty]]
    /\ overwritten = FALSE

Prepare(w, t) ==
    /\ jobs[w].phase = "idle"
    /\ jobs' = [jobs EXCEPT ![w] = [phase |-> "prepared", before |-> graph,
                                     after |-> graph \cup {t}, beforeWeb |-> web]]
    /\ UNCHANGED <<graph, web, lockOwner, overwritten>>

WriteGraph(w) ==
    /\ lockOwner = Unlocked
    /\ jobs[w].phase = "prepared"
    /\ graph = jobs[w].before
    /\ web = jobs[w].beforeWeb
    /\ lockOwner' = w
    /\ graph' = jobs[w].after
    /\ jobs' = [jobs EXCEPT ![w].phase = "graph-written"]
    /\ UNCHANGED <<web, overwritten>>

WriteWeb(w) ==
    /\ lockOwner = w
    /\ jobs[w].phase = "graph-written"
    /\ web' = Projection(graph)
    /\ jobs' = [jobs EXCEPT ![w].phase = "web-written"]
    /\ lockOwner' = Unlocked
    /\ UNCHANGED <<graph, overwritten>>

MarkComplete(w) ==
    /\ jobs[w].phase = "web-written"
    /\ jobs' = [jobs EXCEPT ![w].phase = "complete"]
    /\ UNCHANGED <<graph, web, lockOwner, overwritten>>

Interrupt(w) ==
    /\ jobs[w].phase \in {"graph-written", "web-written"}
    /\ jobs' = [jobs EXCEPT ![w].phase = "interrupted"]
    /\ lockOwner' = IF lockOwner = w THEN Unlocked ELSE lockOwner
    /\ UNCHANGED <<graph, web, overwritten>>

ReplaceWeb(replacement) ==
    /\ lockOwner = Unlocked
    /\ web' = replacement
    /\ UNCHANGED <<graph, lockOwner, jobs, overwritten>>

Recover(w) ==
    /\ lockOwner = Unlocked
    /\ jobs[w].phase # "idle"
    /\ graph = jobs[w].after
    /\ LET matches == web \in {jobs[w].beforeWeb, Projection(jobs[w].after)}
       IN /\ (~CheckWebPreimage \/ matches)
          /\ overwritten' = (overwritten \/ ~matches)
    /\ web' = Projection(graph)
    /\ jobs' = [jobs EXCEPT ![w].phase = "complete"]
    /\ UNCHANGED <<graph, lockOwner>>

Next ==
    \/ \E w \in Writers, t \in Tokens : Prepare(w, t)
    \/ \E w \in Writers : WriteGraph(w) \/ WriteWeb(w) \/ MarkComplete(w) \/ Interrupt(w) \/ Recover(w)
    \/ \E replacement \in {Foreign, Empty} : ReplaceWeb(replacement)

Spec == Init /\ [][Next]_vars

TypeOK ==
    /\ graph \in Graphs
    /\ web \in WebFiles
    /\ lockOwner \in Writers \cup {Unlocked}
    /\ jobs \in [Writers -> [phase : Phases, before : Graphs, after : Graphs, beforeWeb : WebFiles]]
    /\ overwritten \in BOOLEAN

NoRecoveryOverwrite == ~overwritten
====
