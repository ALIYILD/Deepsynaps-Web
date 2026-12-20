"""Standalone Python 3 client. Only remote() sends numeric samples to DeepSynaps."""
import json
import math
import urllib.request

def _validate(samples,rate):
    if not isinstance(samples,list) or not 10<=len(samples)<=2000 or not all(type(x) in (float,int) and abs(x)<=1000000 for x in samples):
        raise ValueError("Expected 10 to 2000 finite numeric samples within ±1000000")
    if type(rate) not in (int,float) or not .01<=rate<=1:
        raise ValueError("Invalid rate")

def predict(samples,rate=.25):
    _validate(samples,rate)
    delta=weight=prev=mse=naive=0.
    points=[]
    for i,actual in enumerate(samples):
        forecast=prev+weight*delta
        err=actual-forecast
        step=rate*err*delta/(.0001+delta*delta)
        weight=max(0,min(1,weight+step))
        mse+=err*err
        naive+=(actual-prev)**2
        delta=actual-prev
        prev=actual
        points.append(dict(i=i,actual=actual,forecast=forecast,weight=weight,delta=delta))
    n=len(samples)
    return dict(release="ds-signal-1.0",rate=rate,count=n,next=prev+weight*delta,rmse=math.sqrt(mse/n),baseline=math.sqrt(naive/n),points=points)

def remote(samples,rate=.25):
    _validate(samples,rate)
    req=urllib.request.Request("https://deepsynaps.ai/.netlify/functions/signal",
        data=json.dumps(dict(samples=samples,rate=rate)).encode(),
        headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=12) as response:
        return json.load(response)

if __name__=="__main__":
    print(predict([0,.2,.4,.6,.8,1,.8,.6,.4,.2])["next"])
