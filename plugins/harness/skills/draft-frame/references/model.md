# Check a flow with a small model

A test runs one order of events. A model tries many orders, so it finds an error that shows only when two things cross. The owner reads two things: the property in one sentence, and the path that breaks it.

## When

| Worth it | Not worth it |
|---|---|
| A lock, or a resource that another system holds for us | A create, read, update or delete, a validation, a mapping |
| A retry, a timeout, a message that arrives twice | A screen or a form |
| Several instances that write the same record | A calculation: a unit test is enough |
| Money or goods that two systems must agree on | Names, structure, readability |

It is no step of each task. Propose it when the flow has the form of the left column.

## How

1. Write the property as one sentence of the business: "a packed parcel goes to the address of its order".
2. Write a model of 60 lines or fewer in Quint. The file has the name of its module, such as `address.qnt`. It has the syntax nearest to TypeScript, and the ideas of TLA+. Each step of the main flow is an action. Then add what the world does: the server stops, the hold ends, the message comes twice, the other system goes on.
3. Run it. `@informalsystems/quint` is a new package, so ask the owner first, and keep it outside the repo:

   ```bash
   quint run --backend=typescript --invariant <property> --max-samples 20000 --max-steps 20 <model>.qnt
   ```

   The TypeScript backend downloads nothing more. `run` tries random paths. "No violation" means that none was found in the samples, not a proof. `quint verify` checks each path up to a number of steps, and it needs Java.
4. When a path breaks the property, change the frame, and run the model again with the change. Write each assumption that the model needs in the part Constraints of `spec.md`, such as "the job is faster than the hold of ten minutes".
5. Write each broken path as a scenario of the frame, and build it as a test on the real code. The model gets old when the code changes, and the test does not.
6. Show the owner the property, the broken path in the words of the business, and what changed in the flow. Keep the model in the task folder, with one line in Notes.

## Example

A change of the delivery address holds the parcels in the warehouse, saves the order, then lets the parcels go. All tests were green. The model found this path: hold, save, the server stops, the hold ends, the warehouse packs with the old address.

```
module address {
  type Parcel = Waiting | Held | Packed

  var orderAddress: str   // what our order says
  var parcel: Parcel      // what the warehouse does
  var label: str          // the address that the warehouse prints
  var at: str             // the next step of our flow

  action init = all { orderAddress' = "old", parcel' = Waiting, label' = "old", at' = "hold" }

  // our flow
  action hold = all { at == "hold", parcel == Waiting,
    parcel' = Held, at' = "save", orderAddress' = orderAddress, label' = label }
  action save = all { at == "save", parcel == Held,
    orderAddress' = "new", at' = "release", parcel' = parcel, label' = label }
  action release = all { at == "release", parcel == Held,
    parcel' = Waiting, label' = "new", at' = "done", orderAddress' = orderAddress }

  // what the world does
  action stopServer = all { at != "stopped",
    at' = "stopped", orderAddress' = orderAddress, parcel' = parcel, label' = label }
  action endHold = all { parcel == Held,
    parcel' = Waiting, orderAddress' = orderAddress, label' = label, at' = at }
  action pack = all { parcel == Waiting,
    parcel' = Packed, orderAddress' = orderAddress, label' = label, at' = at }

  action step = any { hold, save, release, stopServer, endHold, pack }

  val packedGoesToTheOrderAddress = parcel == Packed implies label == orderAddress
}
```
