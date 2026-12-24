// Worked examples indexed by the existing subject code and unit order.
export const unitPractice: Record<string, [string, string][]> = {
  "MA1": [
    [
      "How does a derivative describe the cost of printing one more booklet?",
      "Suppose the cost of printing x booklets is 100 plus twice x plus 0.01 times x squared. At 50 copies the derivative is 3. The exact increase from 50 to 51 copies is 3.01. The difference comes from the curve bending over the interval. Keep the fixed setup cost in the total even though it disappears from the derivative."
    ],
    [
      "How many requests arrive when traffic changes through the hour?",
      "A server receives ten requests per minute at noon and twenty per minute ten minutes later. Assume the rate grows linearly. The area under the rate graph is a rectangle of 100 requests plus a triangle of 50. Integrating the rate gives 150 requests. Multiplying the final rate by ten would overcount the quiet minutes."
    ],
    [
      "What does a gradient tell a delivery planner?",
      "Imagine delivery cost depends on distance and waiting time. At one operating point the partial derivatives are four per kilometre and two per minute. An extra kilometre combined with three fewer minutes changes estimated cost by four minus six. The local estimate is a saving of two. Check the units before comparing components or describing a direction."
    ],
    [
      "How can a differential equation describe a cooling drink?",
      "A drink starts at 80 degrees in a room held at 20 degrees. Suppose its temperature difference from the room halves every ten minutes. The initial difference is 60. After twenty minutes the difference is 15, making the drink 35 degrees. Sketch the curve approaching room temperature and explain why halving the absolute temperature gives the wrong answer."
    ],
    [
      "When do two equations identify a unique price?",
      "Two notebooks and a pen cost 90. One notebook and a pen cost 55. Subtract the second equation from the first to get a notebook price of 35 and a pen price of 20. If the first purchase were exactly twice the second, both equations would describe one line. More receipts help only when they supply independent information."
    ]
  ],
  "PHY1": [
    [
      "Why can an optical fibre guide light around a bend?",
      "In a simple ray model, the core has a higher refractive index than the surrounding cladding. A ray reaching that boundary above the critical angle reflects into the core. Measure incidence from the normal. A tight bend can change the angle enough for some energy to escape. Draw a local normal at each reflection in your diagram."
    ],
    [
      "What does the area under a probability density mean?",
      "Consider a particle confined to a line segment. The integral of the squared magnitude of its wave function over the entire allowed region equals one after normalization. Integrating over the left quarter gives the probability of finding it there. A high narrow peak can contain less probability than a broad low region. Compare areas before drawing conclusions."
    ],
    [
      "Why do two wires of the same material have different resistance?",
      "At a fixed temperature the resistance of a uniform wire is proportional to length and inversely proportional to cross sectional area. Doubling the length doubles the resistance. Doubling the diameter multiplies area by four. Doing both together therefore halves the original resistance. Write the area formula alongside your answer to make the squared dependence visible."
    ],
    [
      "What changes when light intensity rises in a photoelectric experiment?",
      "For light above the threshold frequency, more incident photons can release more electrons per second. At a fixed frequency each photon still carries the same energy. The maximum kinetic energy therefore stays the same in the simple model. Compare saturation current and stopping potential on two labelled curves to show which reading tracks each effect."
    ],
    [
      "Why do small particles expose more surface for the same volume?",
      "Cut an imaginary cube into eight equal cubes by halving each dimension. The volume stays constant. Each new cube has a quarter of the original surface area, so the total exposed area doubles when separated. This geometric argument helps explain surface effects in small particles. It cannot predict every material property because structure and composition also matter."
    ]
  ],
  "CIV1": [
    [
      "How would you compare two routes across a campus?",
      "Start with the journeys students actually make between buildings. Measure walking distance, level changes, bottlenecks and access during rain. A shorter path with steps may exclude some users. Present a route map and a comparison table with the same criteria for both options. Identify which measurements are observations and which assumptions need a site survey."
    ],
    [
      "How does a closed survey reveal measurement error?",
      "A team records a rectangular walk and returns to the starting point. Ideally the signed east and west components cancel, as do north and south. If the remaining components are three metres east and four metres north, the closure error has magnitude five metres. Inspect the field book for transposed digits before considering an adjustment."
    ],
    [
      "What makes a material comparison meaningful?",
      "Imagine comparing two paving samples after a rainy week. Record the sample size, condition, test method and age before comparing measurements. A heavier wet specimen may simply contain more absorbed water. Report the change relative to dry mass when the test calls for it. Explain which property matters for the intended use and which remains unmeasured."
    ],
    [
      "How do dependencies change a construction schedule?",
      "Consider a model project with two days of drawings followed by parallel tasks lasting three and five days. Final assembly takes one day after both finish. The earliest completion is eight days. Reducing the three day task by one day leaves the finish unchanged. Mark the longer branch on a network diagram to explain the result."
    ],
    [
      "How can a water balance uncover missing information?",
      "A hypothetical campus tank receives 900 litres, supplies 720 litres and ends with 120 litres more than it started with. The recorded balance leaves 60 litres unexplained. Possible explanations include leakage, measurement error or an unrecorded use. State the time interval, compare meter readings and check that every volume refers to the same tank."
    ]
  ],
  "ME1": [
    [
      "How do power and energy differ on an equipment bill?",
      "A machine rated at two kilowatts runs at that input for three hours. Its energy use is six kilowatt hours. Another machine drawing three kilowatts for two hours uses the same energy despite higher power. Plot power against time and shade the rectangles. Compare peak demand separately if the question asks about simultaneous operation."
    ],
    [
      "Where does the energy go in a boiler balance?",
      "For a classroom energy balance, suppose a process receives 100 energy units and transfers 78 units to water and steam. The remaining 22 units represent other transfers or storage. Under steady conditions there is no net storage. Draw the chosen boundary and label each stream before calculating efficiency. A different boundary changes which losses are counted."
    ],
    [
      "Why does a four stroke engine need two crankshaft revolutions per cycle?",
      "The piston completes intake, compression, power and exhaust strokes. Each stroke corresponds to half a crankshaft revolution in the ideal description. At 3000 revolutions per minute a cylinder completes 1500 cycles per minute. Distinguish this from the number of cycles across all cylinders. Draw the piston positions at the beginning and end of each stroke."
    ],
    [
      "How does flow affect hydraulic power at constant head?",
      "In a simplified model hydraulic power equals density times gravitational acceleration times volume flow rate times head. If the fluid and head remain unchanged, doubling flow doubles hydraulic power. Input power also depends on efficiency. Keep the flow units consistent when converting litres per second to cubic metres per second, and identify whether the question concerns input or output."
    ],
    [
      "How can a gear ratio change speed and torque?",
      "A driver with twenty teeth turns a driven gear with sixty teeth. Each complete revolution of the driver advances the other gear by one third of a turn. At 900 revolutions per minute the driven speed is 300. In an ideal lossless pair the torque triples. External gears rotate in opposite directions, which a labelled sketch should show."
    ]
  ],
  "EE1": [
    [
      "How can a parallel circuit satisfy both current and voltage rules?",
      "In a paper example, two branches across an ideal six volt source have resistances of three and six ohms. Their currents are two and one amperes. The source supplies three amperes in total. Dividing six volts by this total gives an equivalent resistance of two ohms, below the smaller branch resistance as expected for parallel paths."
    ],
    [
      "Why can alternating current average to zero yet transfer energy?",
      "A sinusoidal current spends equal portions of a cycle above and below zero. Heating in an ideal resistor depends on the square of current, which stays nonnegative. A sine wave with a peak of approximately 1.414 amperes has an RMS value near one ampere. Compare equal heating over a full cycle rather than comparing signed averages."
    ],
    [
      "How do transformer turns affect voltage in the ideal model?",
      "A primary winding has 400 turns and a secondary has 100. The voltage ratio follows the turns ratio, so an ideal alternating input of twenty volts corresponds to five volts at the secondary. With ideal power conservation the current ratio is inverse. State that this classroom relationship neglects losses and depends on changing magnetic flux."
    ],
    [
      "How can you identify the direction of energy conversion in a machine?",
      "Draw arrows for electrical energy, mechanical work and loss. A motor accepts electrical input and supplies mechanical output. A generator accepts mechanical input and delivers electrical output. In a problem with 500 energy units entering and 425 leaving usefully, efficiency is 85 percent. Explain the remaining 75 units before comparing machines with different ratings."
    ],
    [
      "How should a student read a domestic energy table?",
      "Separate appliance power from hours of use. Four ten watt lamps used for five hours consume 200 watt hours. A hundred watt device used for two hours adds another 200. The combined energy is 0.4 kilowatt hours. This calculation estimates consumption only. A load table alone cannot establish whether any physical installation is suitable or safe."
    ]
  ],
  "PHY1L": [
    [
      "How do repeated readings improve a physics lab report?",
      "Suppose three recorded lengths are 12.1, 12.3 and 12.2 centimetres. The mean is 12.2 and the range is 0.2 centimetres. Keep the original readings beside the average so another student can check your calculation. A consistent instrument offset would affect every reading and survive averaging. List that possibility separately from the observed spread."
    ]
  ],
  "CIV1L": [
    [
      "What should a survey field book contain for a useful viva?",
      "Give every observation a station identifier, direction, unit and reference point. Sketch the route while the readings are fresh. If a later calculation suggests that two stations were exchanged, these notes let you reconstruct the sequence. For practice, swap two labels in a copy of the table and explain which independent check would detect the mistake."
    ]
  ],
  "MA2": [
    [
      "Why is a Laplace transform useful for a system with an initial value?",
      "Take a quantity whose derivative plus the quantity itself equals zero, starting at five. Transforming the derivative introduces the initial value into the algebra. The transformed answer is five divided by s plus one, with the sum in the denominator. Inverting gives five times the exponential of negative time. Check both the starting value and the derivative."
    ],
    [
      "Which Fourier coefficients vanish for an even signal?",
      "On an interval symmetric about zero, an even function multiplied by a sine term is odd. Its integral over that interval vanishes. This removes all sine coefficients and leaves the constant and cosine terms. Draw the mirrored halves before doing any integration. A shift in the time origin can change the symmetry that made the calculation simple."
    ],
    [
      "What information is needed to describe heat along a rod?",
      "The temperature varies with position and time. The initial temperature profile describes the entire rod at the start, while boundary conditions describe what happens at its ends. Two rods can start identically and evolve differently if one has insulated ends and the other has fixed end temperatures. Label both axes and specify the conditions in words."
    ],
    [
      "How can you check a root obtained by bisection?",
      "For the equation x squared equals two, the interval from one to two brackets the positive root. The midpoint 1.5 gives a positive residual, so retain the lower half. At 1.25 the residual is negative. The new interval is 1.25 to 1.5. Report its width along with the estimate to show what precision is justified."
    ],
    [
      "Why does sampling without replacement change a probability?",
      "A box contains three blue tickets and two white tickets. The probability that two successive draws are blue without replacement is three fifths times two fourths, or three tenths. Returning the first ticket changes the second factor to three fifths. Draw a tree and update both the favourable count and the total at each branch."
    ]
  ],
  "CHE2": [
    [
      "What can a cell diagram tell you about electron flow?",
      "In a galvanic cell model, oxidation releases electrons at the anode and reduction consumes them at the cathode. Electrons travel through the external path while ions maintain charge balance internally. To check a written explanation, count electrons in the two half reactions and cancel them. Then verify conservation of atoms and total charge in the combined equation."
    ],
    [
      "Why can a small exposed area matter in corrosion?",
      "Imagine a metal surface with a break in a coating. The local environment at that opening may differ from the protected region. If a small anodic region is coupled to a large cathodic region, attack can concentrate locally. Sketch the areas and label the possible current path. A photograph alone cannot establish the exact mechanism or rate."
    ],
    [
      "How does chain structure influence polymer behaviour?",
      "Picture long chains that can slide past each other and compare them with chains connected by many permanent links. The second arrangement restricts movement. This helps explain why a heavily crosslinked material can retain shape when heated under conditions that soften a thermoplastic. Mention temperature and composition when comparing examples, because chain arrangement is only one influence."
    ],
    [
      "How do you compare two water hardness reports?",
      "First check whether both reports express hardness using the same reference compound and units. A figure in milligrams per litre as calcium carbonate describes an equivalent amount. It does not mean that exact mass of solid calcium carbonate was found in the sample. Convert to a common basis before calculating the difference or percentage reduction."
    ],
    [
      "Why can two fuels have different rankings by mass and volume?",
      "Imagine fuel A provides forty energy units per kilogram and has density 0.7 kilograms per litre. Fuel B provides thirty five units per kilogram at 0.9 kilograms per litre. Their volumetric values are 28 and 31.5 respectively. The preferred choice changes with the constraint. Identify whether the problem limits tank volume or carried mass."
    ]
  ],
  "PSP": [
    [
      "Why does a C average sometimes lose its fractional part?",
      "An expression that divides seven by two using integer operands produces three. Assigning this result to a floating point variable happens after division, so the missing fraction never returns. Convert one operand before dividing to obtain 3.5. Include tests with an even and an odd sum, since the even case can hide this mistake completely."
    ],
    [
      "How much space does a C string need?",
      "The text CSBS occupies four visible characters. A conventional C string needs a fifth position for the terminating zero. An array of four characters may store the letters but cannot also hold that terminator. In a trace table mark the position of every character, including the final zero, and distinguish allocated capacity from current string length."
    ],
    [
      "What makes a function easier to test?",
      "Consider a program that reads quiz scores, calculates an average and prints a grade. Separate the calculation from reading and printing so you can call it with a known list. Define what an empty list means before writing the function. Check a single score, a repeated value and a list whose average has a fractional part."
    ],
    [
      "When should a structure be passed by pointer?",
      "A function that must update the quantity in an existing inventory record needs access to that record. Passing a structure by value gives it a copy. Passing a valid pointer allows an intentional change to the original. Sketch the caller's record and the parameter separately. Explain which object still exists after the function returns."
    ],
    [
      "Why should a file loop test the read result?",
      "A program that checks for end of file before reading may process an old value after the final read fails. Instead, let successful conversion or reading control the loop. Test a file with one record and a file ending in a blank line. Record malformed input separately so a formatting mistake is distinguishable from ordinary completion."
    ]
  ],
  "EE2": [
    [
      "How do you read a diode characteristic curve?",
      "Locate voltage on the horizontal axis and current on the vertical axis. Pick two nearby points around the chosen operating point. The voltage difference divided by the current difference approximates incremental resistance there. Using voltage divided by current at one point gives a different quantity. Explain why a curved characteristic makes the distinction significant."
    ],
    [
      "What does a transistor current gain describe?",
      "In a simplified active region example, a base current of twenty microamperes corresponds to a collector current of two milliamperes. Converting both to the same units gives a ratio of one hundred. That ratio describes the stated operating condition. It can change with device and bias, so avoid treating one measured value as a universal constant."
    ],
    [
      "Why can a larger input produce a distorted output?",
      "An idealized amplifier with gain ten maps a small input amplitude of 0.1 to an output amplitude of one. If the output is limited to three, an input amplitude of 0.5 would demand an impossible peak of five. The waveform clips. Draw both the expected linear output and the limited output using the same time axis."
    ],
    [
      "How do you distinguish an OR gate from an exclusive OR gate?",
      "Both gates produce a high output when exactly one of two inputs is high. The distinguishing case is when both inputs are high. Ordinary OR remains high and exclusive OR goes low. Build all four rows of the truth table, then explain why the sum bit of a half adder follows exclusive OR."
    ],
    [
      "Why is a carrier used in a communication system?",
      "A baseband message contains information at its original frequencies. Modulation can move that information into a frequency range suitable for a channel and help separate simultaneous transmissions. Sketch two messages occupying different carrier bands. Label the intended receiver operation and explain what could happen if the occupied bands overlap more than the design allows."
    ]
  ],
  "CCP": [
    [
      "How can you study a constitutional principle through a campus example?",
      "Use an imaginary student council deciding who may book meeting rooms. Separate the written rule, the purpose claimed for it and the way it affects different groups. Compare two allocation procedures and explain what information each publishes. Treat the example as a classroom analogy. For actual constitutional wording, consult the current text assigned by your instructor."
    ],
    [
      "How can a diagram clarify the roles of institutions?",
      "Start with a blank sheet divided into proposal, discussion, implementation and review. Place each institution from your prescribed reading beside the function being discussed. Add a separate arrow for accountability and label the direction. Where procedures differ by subject, note that exception. Avoid presenting a simplified classroom diagram as the complete procedure for every decision."
    ],
    [
      "What is a useful way to compare levels of government?",
      "Choose one public service from the course material. Make separate columns for policy, funding, delivery and review. Fill each cell with the institution identified in the assigned example and a reference to the relevant reading. A blank cell is a research question. This approach makes shared responsibilities easier to discuss than memorizing a list of titles."
    ],
    [
      "How should a project team handle misleading performance results?",
      "Suppose a demonstration reports only successful runs after several failed trials. Record the full sample, explain why each trial was included or excluded, and show how the conclusion changes. Identify the people who might rely on the results. A useful ethics answer proposes a specific correction and assigns responsibility for communicating it to those affected."
    ],
    [
      "How can you analyse a digital publication scenario in class?",
      "A student group wants to share a dataset containing names and attendance. Identify who collected it, the original purpose, who can access the proposed page and whether a summary would meet the same need. Separate facts from questions about permission. Use fictional records for the exercise and refer legal conclusions to current authoritative materials."
    ]
  ],
  "PSPL": [
    [
      "How do you demonstrate that a sorting program works?",
      "Use a short list containing a duplicate, a negative number and an already ordered pair. Record the list after each pass. Check two independent properties at the end. Adjacent values must be in order, and every original value must occur the same number of times. A program that drops duplicates can pass the first check alone."
    ]
  ],
  "CHE2L": [
    [
      "What should you show when two laboratory results disagree?",
      "Keep both recorded results and the units used. Compare sample identifiers, instrument readings, calculation factors and rounding decisions before assigning a cause. Recalculate one line independently from the raw observations. If the discrepancy remains, describe it openly in the discussion and ask the instructor how to proceed under the approved laboratory procedure."
    ]
  ],
  "MA3": [
    [
      "Why does a short pulse spread across frequencies?",
      "A brief pulse changes rapidly in time. Representing that change generally requires a wider range of frequency components than representing a slowly changing pulse of the same shape. Draw a rectangular pulse and its magnitude spectrum. Halving the pulse width doubles the spacing between the centre and first zero of its transform under the usual frequency convention."
    ],
    [
      "How do you interpret a delay in a discrete sequence?",
      "Take the samples two, four and six starting at index zero. Delaying them by one sample gives zero, two, four and six for a causal sequence. In the bilateral Z transform this introduces a factor of z to the power negative one. Write the sample indices explicitly to distinguish a delay from multiplication of every sample by a constant."
    ],
    [
      "When should a business report include the median?",
      "Five orders take four, five, five, six and forty minutes. The mean is twelve minutes, while the median is five. The long order matters for staffing even though most customers wait much less than twelve minutes. Report both measures and inspect the delayed order. Removing it simply because it looks unusual changes the question being answered."
    ],
    [
      "How does conditional probability change the denominator?",
      "Of one hundred visitors, forty use search and twelve of those search users download a paper. The probability of a download given search is twelve divided by forty, or thirty percent. Twelve divided by one hundred describes the joint event. The total number of downloads among visitors who skipped search is still needed to compute the reverse conditional."
    ],
    [
      "How can different paths reveal a missing complex limit?",
      "Consider the ratio of the conjugate of z to z away from zero. Approaching zero along the real axis gives one. Approaching along the imaginary axis gives negative one. A single limit cannot have both values. Two conflicting paths disprove existence, while agreement along only two paths would leave the remaining possibilities open."
    ]
  ],
  "DSA": [
    [
      "Why must binary search use an ordered range?",
      "Start with the unsorted list eight, two, seven, four and nine. Searching for eight by comparing with the middle value seven would discard the left half, including the target. Sorting restores the rule that justifies discarding half the candidates. For a single lookup, also compare the cost of sorting with simply scanning the original list."
    ],
    [
      "Which structure suits undo history and which suits print jobs?",
      "A text editor normally reverses the most recent edit first, so push edits onto a stack and pop the latest one. A basic printer serves jobs in arrival order, so enqueue new jobs at the rear and remove from the front. Trace jobs A, B and C. Then introduce priority printing and explain why the original rule changes."
    ],
    [
      "What is the most useful check after inserting a linked list node?",
      "Draw the original chain A to C. To insert B between them, preserve the reference to C before redirecting A toward B. Traverse from the head and confirm the sequence A, B, C ends at the expected tail. Count reachable nodes as a second check. A correct looking local connection can still leave the remaining list unreachable."
    ],
    [
      "Why can a binary search tree behave like a list?",
      "Insert keys one through five in ascending order into an ordinary unbalanced search tree. Every key goes to the right, and finding five visits all five nodes. Insert three first and distribute the remaining keys on both sides to shorten paths. The ordering rule alone provides no height guarantee. Compare the number of comparisons in both trees."
    ],
    [
      "How can a graph and a hash table work together?",
      "Model campus buildings as vertices and walkways as edges. A hash table maps a building code to its vertex, while adjacency lists describe neighbouring buildings. Breadth first search finds a route with the fewest edges in an unweighted graph. If paths have different walking times, fewest edges may be slower. State the objective before selecting the algorithm."
    ]
  ],
  "OOP": [
    [
      "What does a class invariant protect?",
      "Imagine a booking class with capacity and occupied seats. A useful invariant says occupancy stays between zero and capacity. Put the check in the method that accepts bookings so callers cannot accidentally exceed the limit. Test the last available seat, one request beyond capacity and a cancellation from an empty booking. Explain the state after each rejected request."
    ],
    [
      "When is composition clearer than inheritance?",
      "A shopping cart contains items, so representing the cart as a specialized item makes common operations confusing. Composition lets a cart own a collection of items and calculate its total. Inheritance fits a different situation where a specialized object can genuinely stand in for a general one. Test the proposed relationship by describing what a caller expects."
    ],
    [
      "How does a virtual function affect a C++ call?",
      "Suppose a report interface declares a virtual render method. A table report and a chart report supply separate implementations. A call through a reference to the interface selects the implementation belonging to the actual object. Compare that with a nonvirtual method of the same name. In your trace distinguish the declared reference type from the object's runtime type."
    ],
    [
      "What belongs in the contract of a generic minimum function?",
      "A minimum function over a range needs a meaningful comparison and a defined policy for an empty range. Returning zero is surprising for strings or for a range of positive prices. Consider an optional result or a documented exception. Write tests for an empty collection, equal values and a custom comparison before claiming the template works generally."
    ],
    [
      "How do you choose a container for a sales summary?",
      "A vector preserves a sequence of sales records for later inspection. A map can accumulate totals by product code while keeping keys ordered. Read each valid record once and update the corresponding total. For a check, sum the grouped values and compare that amount with the sum of the original records. Record how malformed rows are handled."
    ]
  ],
  "DE": [
    [
      "Why does the same bit pattern have two numerical meanings?",
      "The eight bits 11111111 represent 255 under unsigned interpretation. In eight bit two's complement they represent negative one. The stored pattern is identical. The chosen representation tells you how to interpret its most significant bit. Write the range for each convention and test what happens when one is added with only eight result bits available."
    ],
    [
      "How can you verify a Boolean simplification?",
      "Take the expression A AND B, OR A AND the complement of B. Factoring A leaves B OR its complement, which is always true for binary inputs. The expression therefore reduces to A. Build a truth table for the original and simplified expressions side by side. Check every combination before comparing the number of gates needed."
    ],
    [
      "How do you trace a multiplexer without memorizing its diagram?",
      "A four input multiplexer uses two selection bits to choose one input. With inputs zero, one, one and zero at indices zero through three, selection ten in binary chooses index two and produces one. Write the index beside each input wire. Reversing the significance of the select bits is a common source of incorrect traces."
    ],
    [
      "Why does a counter need memory?",
      "A combinational circuit gives the same output whenever its current inputs match. A counter must also know the previous count. For a two bit upward counter, list the states zero, one, two and three, then return to zero. Draw the transition caused by each clock edge and specify a reset state so the first transition is unambiguous."
    ],
    [
      "What is the difference between a logic description and its implementation?",
      "A truth table specifies which output belongs to each combination of inputs. A programmable device realizes that relationship using available logic resources and connections. Two implementations can produce the same truth table while using different resources. In a design question, show the required function first, then map it to the blocks provided in the problem."
    ]
  ],
  "UNIX": [
    [
      "How do absolute and relative paths affect reproducibility?",
      "A relative path starts from the current working directory, so a report generator can find different data when launched from another folder. An absolute path identifies a location from the filesystem root but can fail on another machine. Document the project root and give an example input path relative to it. Test the instructions from a fresh project copy."
    ],
    [
      "Why should a shell script distinguish empty input from missing input?",
      "A supplied file with no records may legitimately produce a zero count. A missing file means the calculation could not run. Reporting zero for both situations hides a failure. Design a script interface with a clear error message and an unsuccessful exit status for missing input. Keep ordinary results separate from diagnostics so other tools can consume them."
    ],
    [
      "Why do the steps in a text processing pipeline matter?",
      "Imagine a column containing apple, pear, apple in that order. A tool that combines adjacent equal lines will see three separate groups. Sorting first brings both apple entries together. The result now describes frequency across the whole file, but original order has been lost. Preserve the original data if a later question asks about arrival order."
    ],
    [
      "What is the difference between a program and a process?",
      "A program is a stored set of instructions. Launching it twice can create two processes with separate identifiers and execution state. Imagine two editors opening different documents. Closing one need not close the other. Draw a process table with identifier, state and associated file, then explain which resources might still be shared between the two instances."
    ],
    [
      "How can you assess a backup plan using a classroom example?",
      "Create a fictional project containing a report, a dataset and a configuration file. Decide which versions must be recoverable and how much recent work could reasonably be recreated. A successful copy operation is only the first check. Describe how you would restore a sample into an isolated test folder and compare its contents with the expected version."
    ]
  ],
  "DSAL": [
    [
      "What should you measure when comparing two sorting algorithms?",
      "For the same set of keys, record comparisons and moves separately. Repeat with a sorted sequence, a reverse sequence and a shuffled sequence. A small runtime difference on one run may reflect unrelated system activity. Include input size and ordering alongside the counts. Verify the output before presenting performance results for either implementation."
    ]
  ],
  "OOPL": [
    [
      "How do you show that two objects have independent state?",
      "Construct two accounts with fictional balances and apply a deposit to just one. Print both before and after the operation. If both change, inspect whether the balance was declared as shared class data. Repeat with a shared transaction counter and explain why the counter should change for both views while the individual balances remain independent."
    ]
  ],
  "MA4": [
    [
      "How can a complex line integral depend on the path?",
      "Parameterize the straight segment from zero to one by a real parameter t between zero and one. For the integrand conjugate of z, the integral along this segment is one half. A detour through the point i can produce a different answer. Set up each segment separately, keeping the direction and differential consistent before comparing results."
    ],
    [
      "How do you identify which residues contribute to an integral?",
      "Consider a positively oriented circle of radius two centred at zero and the function one divided by the product of z minus one and z minus three. Only the pole at one lies inside. Its residue is negative one half. Multiplying by two pi i gives negative pi i. Draw the poles before evaluating any residue expressions."
    ],
    [
      "When is a binomial model appropriate for orders?",
      "Suppose each of ten independent orders has a constant probability of 0.2 of being returned. The expected return count is two. The probability of zero returns is 0.8 raised to the tenth power. If several orders come from one customer reacting to the same issue, independence becomes questionable. Discuss the assumption before interpreting the predicted probabilities."
    ],
    [
      "Why can a large convenience sample still be misleading?",
      "A library asks only morning visitors about closing hours and receives a thousand responses. Students who study exclusively in the evening have little opportunity to respond. Increasing the morning sample may improve precision within that group while leaving the coverage problem unchanged. Propose sampling across days and time slots, then describe how each group enters the estimate."
    ],
    [
      "What does a small p value tell a project team?",
      "Suppose a team compares completion times under two layouts. A small p value means the observed test statistic or something more extreme would be unusual under the specified null model. It does not give the probability that the new layout is better. Report the estimated difference, uncertainty and practical value of the saved time alongside the test result."
    ]
  ],
  "DBMS": [
    [
      "How should a store model an order containing several products?",
      "One order can contain several products and the same product can occur in many orders. Introduce an order line between them. Store quantity and the agreed sale price on that line so later catalogue changes do not silently alter earlier transactions. If the same product can appear twice in an order, include a line number in the identifier."
    ],
    [
      "Why can a join inflate a sales total?",
      "Order A has two items and two payments. Joining both detail tables directly to the order produces four combinations. Summing payment amounts across those rows counts each payment twice. First aggregate payments to one row per order and do the same for items. Join the summaries and reconcile the result with a small manually calculated example."
    ],
    [
      "What problem does normalization solve in a student register?",
      "A registration table repeats the department office phone for every enrolled student. Changing the phone in only some rows creates conflicting answers. If the department identifier determines the phone, store that fact in a department table and reference it from registrations. Test the design by asking how to record a new department before its first student enrols."
    ],
    [
      "How can simultaneous bookings lose an update?",
      "Two users read that one seat remains. Each application approves a reservation and writes a remaining count of zero. The final value looks reasonable even though two bookings exist. Draw the interleaved operations and compare them with a serial execution. A conditional update within a suitable transaction can make the second request observe that no seat remains."
    ],
    [
      "What does a recovery log help reconstruct?",
      "Imagine a database interruption after one order commits while another transaction is incomplete. Recovery needs enough information to preserve committed work and prevent unfinished changes from appearing as completed orders. Label the start, update and commit records on a timeline. Whether individual changes need undo or redo depends on the recovery protocol and what reached persistent storage."
    ]
  ],
  "COA": [
    [
      "What happens during a simple load instruction?",
      "Start with the address of the instruction in the program counter. Fetch the instruction, decode its operation and determine the address of the requested data. Read the value and place it in the destination register. Draw separate arrows for the address sent to memory and the data returned. A real processor may overlap several of these logical steps."
    ],
    [
      "How can two processors with the same clock rate finish at different times?",
      "One processor executes a million instructions at two cycles per instruction. Another executes the same instruction count at an average of three cycles. At a gigahertz their execution times are two and three milliseconds respectively. Record instruction count, average cycles and frequency separately. Programs compiled for different instruction sets may also require different instruction counts."
    ],
    [
      "Why does sequential access often help a cache?",
      "A simplified cache line holds four adjacent integers. Starting from an aligned address, a scan over sixteen integers touches four lines. With an initially empty cache and no competing accesses, the first access to each line can miss while the next three hit. Compare that with a traversal that uses only one integer from each new line."
    ],
    [
      "When can interrupts save processor time?",
      "A peripheral produces a reading occasionally. A polling loop repeatedly checks readiness and may spend most of its time finding nothing. An interrupt lets the processor do other work until the device requests attention. Handling interrupts also costs time. Compare the number of checks with the number of events before recommending a method for a particular workload."
    ],
    [
      "How does a pipeline improve throughput?",
      "An ideal five stage pipeline takes five cycles for its first instruction. If each stage accepts new work every cycle, the next nine instructions finish over nine additional cycles. Ten instructions therefore take fourteen cycles under these assumptions. Compare the time for the first result with the average completion rate, then add a stall to your diagram."
    ]
  ],
  "OS": [
    [
      "How do waiting and ready states differ?",
      "A process waiting for a disk read cannot proceed merely because a processor becomes available. Once the read completes, it can enter the ready queue and compete for processor time. Draw a timeline for a program that reads a file and calculates a total. Mark the device completion and scheduler decision as separate events."
    ],
    [
      "How can scheduling change average waiting time?",
      "Three jobs arrive together with execution times of six, two and one milliseconds. Serving them in that order produces waits of zero, six and eight. Serving the shortest first produces waits of zero, one and three. Compute both means. Explain why the second policy needs a duration estimate and how repeated short arrivals might affect long jobs."
    ],
    [
      "How can a resource allocation sketch explain deadlock?",
      "A reporting task holds a printer reservation and waits for a file. A second task holds that file exclusively and waits for the same printer. With one instance of each resource and no forced release, neither task can continue. Draw the cycle, then impose one common order for acquiring resources and explain which dependency disappears."
    ],
    [
      "Why does page replacement depend on access history?",
      "With two initially empty frames, consider page references A, B, A, C. Under least recently used replacement, B leaves when C arrives because A was accessed more recently. Under first in first out, A leaves because it entered earlier. Add a final reference to A and compare the resulting page fault counts for both policies."
    ],
    [
      "How does block size affect unused space?",
      "A file containing ten kilobytes occupies three four kilobyte blocks in a simple allocation model. Two kilobytes in the last block remain unused. With eight kilobyte blocks it occupies two blocks and six kilobytes remain unused. Compare this internal fragmentation with the amount of allocation metadata needed. State that the exercise ignores compression and shared blocks."
    ]
  ],
  "FABS": [
    [
      "Why can a profitable sale leave cash unchanged today?",
      "A fictional shop sells goods for 900 on credit. Their recorded cost is 600. Under the simplified accrual example, gross profit rises by 300 while the customer owes 900 and inventory falls by 600. No cash has arrived. Trace the later collection separately so that you avoid recording the same revenue twice."
    ],
    [
      "What can a current ratio conceal?",
      "Two firms each report current assets of 200 and current liabilities of 100. Their current ratios are both two. One holds mostly cash while the other holds inventory that may take months to sell. Compare the timing of collections and payments before interpreting the figure. A ratio summarizes balances at a date and leaves timing unresolved."
    ],
    [
      "How many units cover a fixed project cost?",
      "A fictional event has fixed costs of 3000 and earns 100 per ticket with a variable cost of 40 per attendee. Each ticket contributes 60 toward fixed costs. Fifty tickets cover the fixed amount. Test the result by calculating revenue and total cost independently. If the venue holds only forty people, explain why the plan needs revision."
    ],
    [
      "How should you average conversion rates across stores?",
      "A store with ten visitors makes five sales. Another with ninety visitors makes nine sales. Their conversion rates are fifty and ten percent. The combined rate is fourteen sales among one hundred visitors, or fourteen percent. The simple average of thirty percent answers a different question because it gives both stores the same weight despite unequal traffic."
    ],
    [
      "Why can advertising and sales rise together without proving causation?",
      "A store increases advertising before a festival and sales rise during the same weeks. Seasonal demand could explain part of the association. Plot the series against time and compare equivalent periods before drawing conclusions. Identify which independent variation in advertising would help distinguish its effect from the calendar. State what the available observations cannot establish."
    ]
  ],
  "DBMSL": [
    [
      "How do you test a query that lists every student and their submissions?",
      "Prepare three students with zero, one and two submissions respectively. Use a left join from students and count a nonnull submission identifier per student. Counting every joined row instead gives the student without submissions a misleading count of one. Check the output against the expected sequence zero, one and two before increasing the dataset."
    ]
  ],
  "OSL": [
    [
      "What makes a scheduling simulation trace convincing?",
      "Give each job an arrival time, a burst duration and an identifier. Include an interval when no job is ready so the simulation must advance the clock without running a process. For a single burst per job, subtract arrival from completion for turnaround, then subtract burst for waiting time. Reconcile total busy time with the sum of bursts."
    ]
  ],
  "CN": [
    [
      "How long does a link take to transmit a file?",
      "A file of one million bytes contains eight million bits. On an ideal link carrying two million bits per second, transmission takes four seconds. Propagation, protocol overhead and queueing add other delays. Draw the interval between the first and last bit leaving the sender separately from the time a bit takes to reach the receiver."
    ],
    [
      "Why does a link need framing?",
      "A receiver observing a continuous stream of bits needs a rule for identifying the boundaries between messages. A length field or a delimiter can provide that rule. If a delimiter also appears inside the payload, the protocol needs an agreed representation for it. Trace two small frames and label precisely which bits belong to the payload."
    ],
    [
      "How does a router choose among possible destinations?",
      "For a paper exercise, imagine a routing table with a broad entry for a region and a more specific entry for one district. A destination in that district matches both. Under longest prefix matching, the more specific entry wins. Translate the example into the binary prefixes supplied in your assignment and underline the matching leading bits."
    ],
    [
      "Why might an application choose a reliable ordered stream?",
      "An application transferring a document needs the recipient to reconstruct every byte in order. A stream transport can provide ordering and retransmission, while the application still decides how to identify a complete document. In live audio, waiting for an old segment may be undesirable. Compare application requirements for completeness, delay and handling of missing data."
    ],
    [
      "What happens between entering a website address and seeing its first page?",
      "The browser may resolve a host name, establish a connection and request a document. The returned document can reference scripts, styles and images that require additional work. Draw a timeline showing which resources can arrive in parallel. Explain how a cached resource changes that timeline without assuming that every visit requires the same sequence."
    ]
  ],
  "SE": [
    [
      "When is an iterative development approach useful for a student project?",
      "A team building a timetable tool can test a small read-only view before implementing reminders. Students may discover that they organize work by deadline instead of course. An early trial makes that distinction visible while the cost of change is small. Write down what each iteration should teach and what decision will depend on the result."
    ],
    [
      "How do you make a search requirement testable?",
      "Replace a request for fast and useful search with a specific example. Given a catalogue containing Database Management Systems, entering its assigned course code should show the correct subject and semester. Add an example for no matches and one for a slow response. Agree on a measurement environment before setting any numerical performance target."
    ],
    [
      "Why separate a resource catalogue from a document viewer?",
      "The catalogue knows which file belongs to a subject. The viewer knows how to display a supported file and offer an original link when previewing fails. If the hosting provider changes, the component responsible for opening files can change independently. Draw the information shared across that boundary and decide which component owns each error message."
    ],
    [
      "Which test cases matter for a submission deadline?",
      "Consider a fictional rule accepting submissions through 17:00 inclusive in the campus time zone. Test one instant before the boundary, the exact boundary and one instant after. Include an example displayed on a device in another zone. Specify whether the service uses upload start or completion time, since that choice changes the expected answer."
    ],
    [
      "How can a team estimate a realistic delivery date?",
      "A feature requires two days for the data model and three days for the interface. Testing needs both and takes another two days. If independent people can start the first tasks together, the earliest finish is five days. With one person doing all work sequentially it becomes seven. Document the staffing assumption beside the estimate."
    ]
  ],
  "AI": [
    [
      "How do you describe a search problem precisely?",
      "For a library robot, define a state by its location and which requested books it carries. A valid action changes location or collects an available book. The goal is delivery of all requested books. A path that minimizes distance may involve more stops. Choose a cost measure and justify why it represents the task being solved."
    ],
    [
      "Why can a route with fewer edges cost more?",
      "A direct link from A to C costs nine. Going through B costs two followed by three. A search minimizing the number of links prefers the direct option, while a search minimizing total cost prefers the route costing five. Draw both paths and record the frontier after each expansion to explain when the algorithms diverge."
    ],
    [
      "How can a rule system represent a prerequisite?",
      "Use a fictional rule that a student is eligible for a workshop after completing either an introductory course or a qualifying exercise. Write both alternatives explicitly. Test a student with the course, another with the exercise and a third with missing records. Distinguish evidence of ineligibility from simply having no recorded evidence of completion."
    ],
    [
      "What is data leakage in an attendance prediction example?",
      "Suppose the task is to estimate next week's attendance from information available today. Including a monthly report finalized after that week gives the model information unavailable at prediction time. Place each feature on a timeline and remove any that arrive too late. A chronological evaluation can then better resemble the way the model would be used."
    ],
    [
      "How can a chatbot handle ambiguous academic questions?",
      "The question about a Java paper might refer to a previous examination or a research article. A useful response asks which kind the student wants and offers the available categories. Build an evaluation set containing abbreviations, incomplete questions and two meanings for one phrase. Score whether a clarification helps the student reach the intended document."
    ]
  ],
  "WEB": [
    [
      "How do semantic headings help a long academic page?",
      "A main heading identifies the subject, second level headings divide units and third level headings label topics. This gives the document a useful outline even without visual styles. Test your proposed structure by reading only the headings in order. If a heading says only More, replace it with the subject of that section."
    ],
    [
      "Why can an older search response overwrite a newer one?",
      "A student types D and then DBMS. The first request might finish after the second. If both replace the same result list unconditionally, the screen ends up showing matches for D. Associate each response with its request or cancel outdated work. In your test, deliberately reverse the response order and verify the final label and results."
    ],
    [
      "What should a server return when a resource is missing?",
      "Separate a valid query with no matching file from an unexpected failure while reading the catalogue. The first can tell a student that the resource is unavailable. The second should offer a retry without implying that the file was deleted. Write a response contract covering success, empty results and failure, then map each one to visible feedback."
    ],
    [
      "How can a catalogue avoid repeated database requests?",
      "A page displaying twenty subjects might make one request for the subject list and then one for every resource count. A grouped query or a batched lookup can return counts together. Include subjects with zero resources and compare totals to a small reference table. Measure the request count before and after changing the design."
    ],
    [
      "Where should a web application keep shared state?",
      "A selected semester that needs a shareable address belongs naturally in a route or query parameter. A temporary menu state can stay local to its component. Data that several pages read can use a shared cache with a clear refresh rule. Test a direct visit, a browser refresh and the Back button to check those decisions."
    ]
  ],
  "BA": [
    [
      "How do you turn a vague business goal into an analytics question?",
      "A library wants better engagement. Start with one decision, such as whether to move search above the semester list. Define success as the proportion of study sessions that reach a relevant resource within a chosen interval. Decide which visits qualify and how to handle repeat views. Ask whether the metric could rise while the actual experience worsens."
    ],
    [
      "What chart should compare downloads across subjects?",
      "Use a sorted bar chart to compare subject totals over the same period. Start the quantitative axis at zero so differences in bar length are meaningful. If the goal changes to comparing weekly trends, use separate lines or small multiples. Label whether the numbers count files opened, downloads completed or distinct students, since these measures differ."
    ],
    [
      "Why should a dashboard report a distribution alongside a total?",
      "Two subjects may each record one hundred file opens. In the first, one file receives ninety opens and ten other files share the rest. In the second, ten files receive ten opens each. The totals hide this concentration. Compare the share of the most popular file and count how many files received no visits."
    ],
    [
      "How do you evaluate a demand forecast against a simple baseline?",
      "Suppose actual orders over three days are ten, fourteen and twelve. A model predicts twelve every day. Absolute errors are two, two and zero, with a mean of four thirds. Compute the same measure for a baseline using the previous day's available count. Use identical evaluation dates and explain how missing first-day history is handled."
    ],
    [
      "How can limited study time become an optimization problem?",
      "A student has four hours. Activity A takes three hours and covers eight practice points. Activities B and C take two hours each and cover five points each. If activities cannot be split and points do not overlap, B and C together cover ten. List feasible combinations before assuming the highest individual score gives the best schedule."
    ]
  ],
  "CNL": [
    [
      "What makes a network simulation report reproducible?",
      "Record the simulated topology, link rates, delay assumptions, packet sizes and duration. Run the same workload with one parameter changed and present the two results on a common scale. If the simulator includes randomness, record the seed or repeat the experiment. Explain whether the reported throughput includes headers and whether initial setup time is counted."
    ]
  ],
  "WEBL": [
    [
      "How do you test a responsive file viewer before a demonstration?",
      "Choose a long file name, an unavailable preview and a document that opens normally. At phone width, check that the share action, original source and close button remain reachable. Repeat using keyboard navigation and larger text. Copy the link into a separate browser session and check that it opens the same file without relying on previous page state."
    ]
  ],
  "ML": [
    [
      "What does a majority class baseline reveal?",
      "Among one thousand fictional orders, 950 arrive on time. Predicting on time for every order achieves 95 percent accuracy while missing every late delivery. If the purpose is to warn customers, measure how many late orders are identified and how often warnings are false. Document the cost of each mistake before choosing a threshold."
    ],
    [
      "How do regression and classification differ for delivery planning?",
      "Predicting delivery time in minutes is a regression task. Predicting whether a parcel will miss a promised time is classification. Both can use information such as distance and dispatch hour. A five minute error has different consequences near a deadline. Compare one numerical prediction and one category prediction for the same fictional order."
    ],
    [
      "Why can scaling matter in customer clustering?",
      "A dataset contains annual spending in thousands of currency units and visits per month between one and ten. With raw Euclidean distance the spending column may dominate simply through its numerical range. Plot two customers before and after scaling. Explain whether the chosen transformation reflects the business importance of both features and inspect sensitivity to unusual records."
    ],
    [
      "Why do neural networks use nonlinear activation functions?",
      "Composing several affine transformations without a nonlinearity still gives a single affine transformation. For a simple demonstration, substitute twice x plus three into four times the input minus one. The result is eight x plus eleven. Draw a target relationship that changes slope and consider how a piecewise activation can represent that behaviour."
    ],
    [
      "How should a team report model performance across groups?",
      "A single overall error can conceal poor predictions for infrequent routes. Report the sample size and error for each relevant route group, alongside the overall result. Very small groups can produce unstable estimates. Show the uncertainty and avoid treating one difference as conclusive. Check that no record belonging to the same trip appears across training and evaluation."
    ]
  ],
  "CC": [
    [
      "How does variable demand influence cloud capacity planning?",
      "A fictional portal receives most traffic during two registration days. Fixed capacity sized for the peak sits partly unused during quieter periods. Elastic capacity may reduce idle resources, but startup delay and service limits still matter. Draw a demand curve and a proposed capacity curve. Mark any interval where demand exceeds the capacity actually available."
    ],
    [
      "How does a virtual machine differ from a container?",
      "A virtual machine normally includes a guest operating system. Containers usually share the host kernel while isolating application processes and dependencies. Compare startup overhead, compatibility and the boundary required by a workload. For a classroom diagram, label the application, libraries, kernel and underlying hardware in both arrangements. Avoid assuming every implementation has identical isolation properties."
    ],
    [
      "Why might a file service separate storage from application servers?",
      "If files exist only on one application server, another instance may receive a request for a document it cannot find. A shared object store can provide a common location, while the catalogue holds metadata and access rules. Trace an upload and a later download through different application instances. Identify what happens if the metadata update fails."
    ],
    [
      "How can you compare two fictional hosting plans fairly?",
      "Plan A charges ten credits for each active hour. Plan B charges forty fixed credits plus five per active hour. At eight hours both cost eighty credits. Below that point A costs less under these assumptions. Include storage, transfer and support as separate rows when extending the exercise. Keep the workload identical across both columns."
    ],
    [
      "What should an access review for a class project include?",
      "List each role, the resources it needs and the actions it must perform. A student might read public notes while an editor can publish corrections. Assign responsibility for reviewing unused permissions when team membership changes. Keep the exercise on fictional accounts and document the approval process for exceptional access rather than sharing identity credentials between teammates."
    ]
  ],
  "IS": [
    [
      "How do confidentiality, integrity and availability apply to a library?",
      "Private subscriber addresses require restricted access. Published notices need accurate content and a record of authorized corrections. A library also needs continuity when its hosting service is unavailable. Give one design measure and one observable check for each goal. A cached timetable improves availability but needs a visible update date so students can judge its freshness."
    ],
    [
      "What is the difference between protecting content and confirming its origin?",
      "A confidential message should be readable only by intended recipients. A public circular can be readable by everyone yet still need evidence of its origin. Describe the audience, sender and verification requirement for each case. In an implementation plan use established platform services and maintained libraries, and document how users see the result of verification."
    ],
    [
      "Why distinguish account authentication from authorization?",
      "A staff member may successfully sign in but still lack permission to publish notices. Authentication answers who is using the service. Authorization determines whether that identity has the requested capability. Create a classroom table pairing roles with permitted actions. Include a case where a previously authorized editor changes responsibilities and explain when the permission record should be updated."
    ],
    [
      "What is useful in a defensive network inventory?",
      "For an imaginary college service, list each managed component, its owner, its purpose and the information it handles. Add the approved communication relationships from the system design. A diagram should explain why each relationship is necessary. Use the inventory to assign responsibility for maintenance, service monitoring and incident communication when a component becomes unavailable."
    ],
    [
      "How should a public application handle an unexpected error?",
      "Show the visitor a brief explanation and a useful next action, such as retrying or returning to the catalogue. Keep diagnostic detail in restricted operational records and avoid including personal information unnecessarily. Give support a reference number that can connect the report to the event. Test that recovery leaves bookmarks and unrelated settings intact."
    ]
  ],
  "OB": [
    [
      "How can two people interpret the same team meeting differently?",
      "One teammate sees rapid decisions as efficiency while another sees little opportunity to contribute. Separate observable events, such as speaking time and recorded decisions, from interpretations of intent. Gather accounts from both participants before recommending a change. A written agenda and a short period for independent suggestions offer a concrete experiment for the next meeting."
    ],
    [
      "Why might a reward system change behaviour unexpectedly?",
      "A team rewards the number of completed tickets. Members begin selecting small tasks while difficult integration work waits. Compare completion counts with unresolved dependencies and feedback from users. Propose a combination of team outcomes and individual learning goals. Explain how the group would check for unintended incentives after the next project cycle."
    ],
    [
      "What can a project group do when one member dominates discussion?",
      "Collect independent ideas before a meeting, rotate the facilitator and ask participants to describe one concern about each option. Record the decision and its rationale. At the following meeting, check whether contributions became more evenly distributed and whether relevant concerns appeared earlier. Participation counts help describe behaviour but cannot measure the quality of every idea."
    ],
    [
      "When should a project lead change their communication style?",
      "A new volunteer may need a demonstration and a clear checklist before handling a submission. An experienced contributor may need only the objective, constraints and review date. Compare the two assignments and identify the evidence that would justify more autonomy. Agree on how either contributor can raise a problem without waiting for a formal meeting."
    ],
    [
      "How can you study organizational culture from routine decisions?",
      "Compare what a team says about quality with the time it actually reserves for reviewing work. Observe which concerns receive attention when a deadline approaches. Use several incidents instead of treating one memorable event as representative. Describe an alternative explanation, such as temporary staffing pressure, before drawing a conclusion about the group's usual values."
    ]
  ],
  "MP": [
    [
      "What is a useful scope for a mini project?",
      "Choose a small problem with a visible result. A prototype could let a student select a course, open a unit and share a specific document. Define success with a test performed by someone outside the team. Record one failure and the resulting revision. Keep optional features in a separate backlog so the core demonstration remains complete."
    ]
  ],
  "MLL": [
    [
      "What should accompany a machine learning laboratory submission?",
      "Record the dataset version, feature definitions, target, split rule and baseline. Fit preprocessing using the training portion and apply the learned transformation to the evaluation portion. Include a small table of predictions and actual values that a reader can check by hand. Explain one error in context and describe what additional evidence could clarify its cause."
    ]
  ],
  "BD": [
    [
      "When is a single machine still a reasonable choice?",
      "A team has a modest dataset that fits comfortably in memory and a daily report that finishes in minutes. Distributing the work adds scheduling, communication and maintenance costs. Estimate how quickly the dataset grows and which operation consumes the most time. Compare an improved local workflow against the projected workload before proposing a distributed design."
    ],
    [
      "How does a grouped count move through a distributed job?",
      "Two partitions contain visits to pages A and B. The first contains three visits to A and one to B. The second contains two visits to A and four to B. Local summaries can reduce the data transferred before grouping by page. Combining them gives five visits each. Compare this result with counting the original rows."
    ],
    [
      "Why might a distributed transformation appear to finish instantly?",
      "Some processing frameworks record transformations as a plan and defer execution until an action requests an output. Timing only the construction of a filtered dataset therefore misses most of the work. Include the action that materializes the required result in your measurement. State whether previous computations were cached when comparing a first and second run."
    ],
    [
      "How do access patterns guide document design?",
      "A store frequently opens an order together with the delivery address used at purchase time. Keeping an address snapshot inside the order can preserve that history. The customer's current address belongs to a separate record that may change. Explain which facts should change together and which must remain historically accurate when choosing between embedding and references."
    ],
    [
      "Why should a dashboard distinguish event time from arrival time?",
      "A purchase occurs just before midnight but its record arrives at the reporting service a few minutes later. Grouping by arrival date assigns the sale to the following day. A report about customer behaviour may need event time instead. Define the reporting time zone and explain how a late correction changes a previously published daily total."
    ]
  ],
  "IOT": [
    [
      "What information travels from a sensor to a dashboard?",
      "Start with the physical quantity, the recorded value, its unit, the device identifier and the observation time. Follow one fictional reading through a gateway, storage service and display. If a graph shows a sudden jump, these fields help distinguish a changed environment from a device replacement or unit conversion. Identify where each transformation is recorded."
    ],
    [
      "Why should a control system distinguish a missing reading from zero?",
      "A reading of zero can be a valid observation. A missing value means the system lacks a current measurement. Plot a short sequence containing both cases and show how replacing missing observations with zeros changes the average. For an offline classroom model, mark uncertain intervals explicitly and describe how a user would recognize an outdated display."
    ],
    [
      "How do you compare two platforms for an educational prototype?",
      "Begin with the signals the project needs to represent and the expected volume of observations. Compare supported interfaces, available memory, documentation and the ability to export data for analysis. Build a table of requirements with measurable acceptance criteria. A platform with more features may still complicate a small project if the team cannot maintain it."
    ],
    [
      "Why do message delivery guarantees matter in a sensor application?",
      "A counter receives the same observation twice after a connection interruption. Adding every received value would overstate the total. Include an observation identifier and describe how duplicate records are recognized. Contrast this with a dashboard that displays only the latest value. Explain which delivery behaviour each application needs and what happens when messages arrive out of order."
    ],
    [
      "What should happen when an educational device is retired?",
      "Identify the records associated with the device, the account responsible for it and any dashboards that depend on its readings. Retire its access through the approved management process and label the final observation time. Decide which historical summaries remain useful. Update the inventory so a future maintainer can distinguish a retired device from a temporary outage."
    ]
  ],
  "PE1": [
    [
      "How can you compare two professional electives?",
      "Choose a question you want to answer by the end of the term. For each elective, find one unit and one assessed activity that would help you answer it. Compare prerequisite knowledge, practical work and the kind of evidence you could add to a portfolio. Confirm availability against the current department list before planning around a title."
    ]
  ],
  "OE1": [
    [
      "How do you connect an open elective to CSBS?",
      "Pick one concept from the elective and describe a situation where it changes a software or business decision. A design elective might affect how a timetable presents clashes. A communication elective might change how an incident report explains uncertainty. Prepare an example from each discipline and state where the analogy stops being useful."
    ]
  ],
  "PRJ": [
    [
      "What makes a first phase project proposal testable?",
      "Replace a broad goal such as improving the library with a claim about a specific task. For example, students should be able to reach a named unit using a shared link. Document the current journey, the proposed change, the participants and the measurement rule. Include one outcome that would cause the team to reconsider its design."
    ]
  ],
  "PE2": [
    [
      "How should you organize revision for a specialized elective?",
      "Begin with the learning outcomes listed in your actual course outline. Connect each outcome to a definition, a solved example and a question that requires a decision. For two related techniques, prepare a comparison using identical inputs and constraints. Mark any missing evidence before the final revision session so you know which questions to take to class."
    ]
  ],
  "PE3": [
    [
      "How can two electives support one portfolio project?",
      "Use the same fictional company problem for both subjects while keeping the assessed contributions separate. One elective might guide a forecasting method and another might guide the dashboard used to explain its output. Write a short statement identifying each contribution and its evidence. Confirm the submission rules with both instructors before reusing material across assessed work."
    ]
  ],
  "PRJF": [
    [
      "What should a final project demonstration prove?",
      "Start with the original problem and show a representative task from beginning to end. Follow it with a difficult case such as an unavailable file or incomplete record. Compare the result with a baseline using the same conditions. End with one limitation and a justified improvement. Keep a reproducible example available if a live dependency becomes unavailable."
    ]
  ],
  "INT": [
    [
      "How can you describe internship work without exposing confidential material?",
      "Describe the problem category, your responsibilities and the reasoning behind one decision. Replace real customer examples with fictional data and obtain permission before including any company material. Separate your personal contribution from work completed by others. A useful reflection identifies something you initially misunderstood, the feedback that corrected it and how your approach changed."
    ]
  ],
  "SEM": [
    [
      "How do you prepare for questions after a technical seminar?",
      "Write the main claim in one sentence and identify the evidence supporting it. Prepare one slide explaining a limitation and another showing a competing interpretation. Ask a classmate to challenge a key assumption. During practice, distinguish what the cited work demonstrates from what you infer. If the evidence is incomplete, explain what additional observation would help."
    ]
  ]
};
