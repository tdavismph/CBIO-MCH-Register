#!/usr/bin/env python3
"""Puts src/geo_core.js and src/geo_mch.js into index.html between the two marker lines. Run after changing either file."""
import re,io
p="index.html";s=open(p,encoding="utf-8").read()
a="/* >>> src/geo (do not edit here; edit src/geo_core.js and src/geo_mch.js, then run build.py) >>> */";b="/* <<< src/geo <<< */"
body=a+"\n"+open("src/geo_core.js",encoding="utf-8").read()+open("src/geo_mch.js",encoding="utf-8").read()+b
i,j=s.index(a),s.index(b)+len(b)
open(p,"w",encoding="utf-8").write(s[:i]+body+s[j:])
print("index.html rebuilt")
