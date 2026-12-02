# Week 03

<!-- Your own reflection on the week, in English, about one A4 page. The points for the week are under "Weekly report"
on the week page in Canvas, and README.md in this folder tells you how to write it. Write your text below this comment;
pictures go in report/img/. -->

I have worked with SQL and databases before, but it was long ago. I am currently attending a Database course parallell to this one, but we have just gotten started. In that course we use PostgreSQL so I had already installed that program before installing MariaDB. The install itself went fine, but the PATH-variable did not get set, so the mariadb command in my bash was undefined. I consulted the guide in the assignment troubleshoot section but it did not solve my issue. I had to go to windows enviromental variables and add the PATH manually. I had done this previously when I installed PHP last semester. 

I completed the 3-10 exercise relatively quickly. Since I am attending another course that also touches SQL I had some practice in the recent weeks. This exercise basically included everything I've learnt so far in that other course also, so I understood everything.

3-20 served as more repetition for me. As I mentioned in an earlier report I have written web-servers in JS before (using Deno) meaning that I am very familiar with async/await and asyncronous code. I still went through the entire exercise to make sure there was nothing I was missing. But of course repetition is always good too :)

3-30 was also alot I've already gone through in my other course. The other week we had a lecture about SQL injection and why its important to use placeholders. I found this exercise very fun though because its starting to feel like working towards a real application. Requesting data from a DB and then reading it is very fun, but something I have done before (just not with MariaDB) but the logic / thinking is the same.

3-35 was something new for me. I have only worked with DBs / webservers using a web-application (website). I have never written my "own" commands for the terminal. I have worked with classes in JS before but not exactly like this. I did however understand the "flow" of writing the commands fairly quickly. I did however get into an issue when I tried to run:
```bash
node --env-file=practice/3-30/.env practice/3-35/cli.js < practice/3-35/commands.txt
```
I just got the error: 
```bash
stdin is not a tty
```
The solution I found was to instead write:
```bash
node --env-file=practice/3-30/.env practice/3-35/cli.js --file practice/3-35/commands.txt
```
Then my commands were executed and I got the correct exit-code after running echo $?