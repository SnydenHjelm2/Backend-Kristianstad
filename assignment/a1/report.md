# Bulding the API
I did'nt struggle while building the API too much. Since I've built webservers before, I am very comfortable with the thinking / logic behind creating an API. I had to look through some of the previous exercises to refresh on the express / node syntax, but it went pretty smooth. I did not copy / paste any code from the exercises because the best way for me to learn is to write the code myself. After completing each endpoint I tested it with a curl request. I made sure everything worked as I intended before moving on to making the commands. For now I only made the G requirements. If I feel like I have time, I will probaly implement the VG requirements later.

I decided to have the methods in "namespaces" because I think that it looks better and it is how I am used to code. This is of course mostly just a preference, but all of my methods lie under the constant "product" or "supplier" which I then export. 

## VG Part
When writing the VG part (filters) I ran into some problems. Writing the method in methods.js was straight forward enough, but when it came time to check the queries in the router it became trickier. I wanted to do it in a nice way, so that I didnt have to add basically the same logic as in methods.js (product.filter). I tried a couple of different options but they always had som type of flaw, like me not knowing which value belonged to which query or that only /products or both querying being set would work. The solution I ended up with I am satisfied with, but I feel like there might be a better option. I also had to we-write my toWholeNumber function so that the last test (SQL-injection test) didnt return all the products and instead returned 400. This was because I had only used parseInt in my function, and parseInt makes "1 OR 1=1" into 1. Number() does not however. I then run parseInt afterwards to get rid of decimals.

# Building commands
Building the commands was harder for me, since I had never done this before, the only time being in the 3-35 exercise. Neadless to say I was way less confident on this part. Therefore I had to look at the 3-35 way more, to refresh and understand what I was supposed to do. Even though I was pretty inexperienced with this, I think it went well overall. I did encounter a couple of problems, but the most severe one was that I forgot an "await" before a method-call and therefore did'nt get the expected result.

I guess what I'd do diffrently for next time is to read up more about the commands and maybe write a couple of programs of my own, with commands, to practice.

# Database
I made a ER-diagram to show the database tables and how they are related to each other. See the image:

![Database ER-Diagram](DB-A1.png)

# SQL Injection
To prevent SQL injection I use placeholders in all my SQL statements where a input from the user is required. The placeholders make it so that whatever value is placed in the placeholder is never read as SQL. It is instead just read as it is (a string or other datatype). It is therefore not possible for the user to alter or manipulate the SQL statement itself and access data that we don't want them to. An example below:

In my product.filter method I have the SQL statement:

```sql
SELECT * FROM product WHERE supplier_id = ?
```

If I didnt use a placeholder here, someone could manipulate this SQL using this URL:

- /products?supplier_id=1%20OR%201=1

The SQL statement would become:

```sql
SELECT * FROM product WHERE supplier_id = 1 OR 1=1;
```

Since 1=1 always becomes TRUE this will match every product in the database, and not only the one to a specified supplier. This could be especially dangerous if you have more sensitive in your database like passwords etc.  