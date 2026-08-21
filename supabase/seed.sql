insert into public.questions (topic, difficulty, prompt, choices, correct_index) values
-- javascript / easy
('javascript', 'easy', 'Which keyword declares a block-scoped variable in JavaScript?', '["var", "let", "def", "const only"]', 1),
('javascript', 'easy', 'What does `typeof []` return?', '["array", "object", "list", "undefined"]', 1),
('javascript', 'easy', 'Which method adds an item to the end of an array?', '["push", "pop", "shift", "unshift"]', 0),
('javascript', 'easy', 'What is the result of `2 + "2"` in JavaScript?', '["4", "\"22\"", "NaN", "22"]', 1),
('javascript', 'easy', 'Which symbol is used for strict equality?', '["=", "==", "===", "!=="]', 2),
-- javascript / medium
('javascript', 'medium', 'What does `Array.prototype.reduce` return if called on an empty array with no initial value?', '["undefined", "0", "throws a TypeError", "null"]', 2),
('javascript', 'medium', 'Which of these creates a shallow copy of an object `obj`?', '["obj", "{...obj}", "obj.clone()", "new Object = obj"]', 1),
('javascript', 'medium', 'What is a closure?', '["A loop construct", "A function bundled with its lexical scope", "A CSS selector", "An async error handler"]', 1),
('javascript', 'medium', 'What does `Promise.all` do if one promise rejects?', '["Ignores it", "Rejects immediately with that reason", "Waits for all to settle", "Retries automatically"]', 1),
('javascript', 'medium', 'Which statement about `this` in an arrow function is true?', '["It is dynamically bound", "It is lexically inherited from the enclosing scope", "It always refers to the global object", "It cannot be used"]', 1),
-- javascript / hard
('javascript', 'hard', 'What is the output of `console.log(0.1 + 0.2 === 0.3)`?', '["true", "false", "NaN", "SyntaxError"]', 1),
('javascript', 'hard', 'What does the event loop process first: microtasks or the next macrotask?', '["Macrotasks", "Microtasks", "Whichever was queued first", "They run in parallel"]', 1),
('javascript', 'hard', 'What does `Object.freeze` prevent?', '["Only adding new properties", "Only deleting properties", "Adding, deleting, and reassigning existing properties", "Nothing at runtime, only TypeScript"]', 2),
('javascript', 'hard', 'What is a WeakMap key restricted to?', '["Any value", "Strings only", "Objects (garbage-collectable references)", "Numbers only"]', 2),
('javascript', 'hard', 'What does tagged template literal syntax look like?', '["fn`text ${expr}`", "fn(`text ${expr}`)", "`fn text ${expr}`", "fn->`text`"]', 0),
-- python / easy
('python', 'easy', 'Which keyword defines a function in Python?', '["func", "def", "function", "lambda"]', 1),
('python', 'easy', 'What data type is returned by `range(5)`?', '["list", "tuple", "range object", "generator"]', 2),
('python', 'easy', 'Which of these is a mutable type?', '["tuple", "str", "list", "int"]', 2),
('python', 'easy', 'What does `len("hello")` return?', '["4", "5", "6", "Error"]', 1),
('python', 'easy', 'Which operator is used for floor division?', '["/", "//", "%", "**"]', 1),
-- python / medium
('python', 'medium', 'What does a Python decorator do?', '["Wraps a function to extend its behavior", "Deletes a function", "Compiles code to C", "Only used for classes"]', 0),
('python', 'medium', 'What is the difference between `is` and `==`?', '["No difference", "`is` checks identity, `==` checks equality", "`is` checks equality, `==` checks identity", "`is` only works on numbers"]', 1),
('python', 'medium', 'What does a generator function use to yield values lazily?', '["return", "yield", "async", "break"]', 1),
('python', 'medium', 'What does `*args` collect in a function signature?', '["Keyword arguments as a dict", "Positional arguments as a tuple", "Nothing, it is invalid", "A single list argument"]', 1),
('python', 'medium', 'Which of these correctly opens a file with automatic closing?', '["open(\"f\") as f", "with open(\"f\") as f:", "file.open(\"f\")", "read(\"f\")"]', 1),
-- python / hard
('python', 'hard', 'What does the GIL primarily restrict in CPython?', '["Disk I/O", "True parallel execution of Python bytecode across threads", "Network sockets", "Garbage collection entirely"]', 1),
('python', 'hard', 'What is the MRO (Method Resolution Order) used for?', '["Sorting dict keys", "Determining attribute lookup order in multiple inheritance", "Ordering async tasks", "Import order"]', 1),
('python', 'hard', 'What does `functools.lru_cache` do?', '["Logs function calls", "Caches function results by arguments", "Limits recursion depth", "Runs functions concurrently"]', 1),
('python', 'hard', 'What is the output type of a dict comprehension?', '["list", "set", "dict", "tuple"]', 2),
('python', 'hard', 'What does `__slots__` do on a class?', '["Adds dynamic attributes", "Restricts instances to a fixed set of attributes, saving memory", "Enables multiple inheritance", "Nothing, it is deprecated"]', 1),
-- sql / easy
('sql', 'easy', 'Which SQL clause filters rows before aggregation?', '["HAVING", "WHERE", "GROUP BY", "ORDER BY"]', 1),
('sql', 'easy', 'Which statement is used to retrieve data?', '["GET", "FETCH", "SELECT", "SHOW"]', 2),
('sql', 'easy', 'What does `NULL` represent in SQL?', '["Zero", "An empty string", "An unknown/missing value", "False"]', 2),
('sql', 'easy', 'Which keyword removes duplicate rows from a result set?', '["UNIQUE", "DISTINCT", "FILTER", "GROUP"]', 1),
('sql', 'easy', 'Which join returns only matching rows from both tables?', '["LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "FULL OUTER JOIN"]', 2),
-- sql / medium
('sql', 'medium', 'Which clause filters rows after aggregation?', '["WHERE", "HAVING", "ON", "LIMIT"]', 1),
('sql', 'medium', 'What does a composite primary key consist of?', '["Two tables", "More than one column jointly unique", "A foreign key and a check", "A single auto-increment column"]', 1),
('sql', 'medium', 'What is the purpose of an index?', '["Enforce uniqueness only", "Speed up row lookups at the cost of write overhead", "Store backups", "Encrypt data"]', 1),
('sql', 'medium', 'What does `ROW_NUMBER() OVER (PARTITION BY x ORDER BY y)` do?', '["Sums y grouped by x", "Numbers rows within each x group ordered by y", "Deletes duplicate x values", "Filters rows where x = y"]', 1),
('sql', 'medium', 'What isolation level prevents dirty reads but allows non-repeatable reads?', '["READ UNCOMMITTED", "READ COMMITTED", "SERIALIZABLE", "REPEATABLE READ"]', 1),
-- sql / hard
('sql', 'hard', 'What problem does a covering index solve?', '["Avoids a table lookup by including all needed columns in the index itself", "Prevents deadlocks", "Enforces foreign keys", "Compresses table storage"]', 0),
('sql', 'hard', 'What does MVCC (Multi-Version Concurrency Control) primarily enable in Postgres?', '["Faster DDL", "Readers not blocking writers and vice versa", "Automatic sharding", "Schema-less tables"]', 1),
('sql', 'hard', 'What is a deadlock in a database?', '["A slow query", "Two transactions each waiting on a lock the other holds", "A corrupted index", "A missing foreign key"]', 1),
('sql', 'hard', 'What does `EXPLAIN ANALYZE` show that plain `EXPLAIN` does not?', '["The SQL syntax tree", "Actual execution time and row counts, not just the plan", "Table schema", "Index definitions"]', 1),
('sql', 'hard', 'What is row-level security (RLS) used for in Postgres?', '["Compressing rows", "Restricting which rows a role can see/modify via policies", "Partitioning tables", "Replicating data"]', 1);
