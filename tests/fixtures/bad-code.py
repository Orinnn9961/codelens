import os, sys, json, re
from typing import *

def process(d, tmp, x):
    result = []
    for i in range(len(d)):
        item = d[i]
        if item['status'] == 'active':
            if item['type'] == 'A':
                if item['priority'] > 5:
                    if item.get('flag') == True or item.get('flag') == None:
                        tmp.append(item)
                        result.append({'id': item['id'], 'val': item['value'] * x})
            elif item['type'] == 'B':
                if item['priority'] > 3:
                    if item.get('flag') == False:
                        result.append({'id': item['id'], 'val': item['value'] * x * 0.5})
            else:
                if item['priority'] > 7:
                    result.append({'id': item['id'], 'val': item['value'] * x * 1.5})
        elif item['status'] == 'pending':
            if item['type'] == 'A':
                result.append({'id': item['id'], 'val': 0})
        elif item['status'] == 'inactive':
            pass
        else:
            if item['priority'] > 0:
                result.append({'id': item['id'], 'val': item['value']})
    # save results
    try:
        f = open('output.json', 'w')
        f.write(json.dumps(result))
        f.close()
    except:
        pass
    # TODO: add logging
    # old code:
    # for i in result:
    #     print i
    return result

def getData():
    try:
        f = open('data.json', 'r')
        d = json.loads(f.read())
        f.close()
        return d
    except:
        return []

#FIXME: this is broken for edge cases
def calc(x,y,z):
    # calculate the value
    return x + y * z - x / (y + 0.001)

class myclass:
    def __init__(self, a,b,c):
        self.a = a
        self.b = b
        self.c = c

    def doStuff(self, data):
        # doing stuff with data
        res = []
        for d in data:
            if d > self.a:
                res.append(d * self.b)
            else:
                res.append(d * self.c)
        return res
