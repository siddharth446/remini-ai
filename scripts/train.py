"""Train a small residual luminance predictor on deterministic synthetic edges.
Run from the project root with Python, NumPy and scikit-learn.
"""
import numpy as np, json
from sklearn.neural_network import MLPRegressor
rng=np.random.default_rng(24)
n=75000
y,x=np.mgrid[-3:4,-3:4]
angle=rng.uniform(0,6.283,(n,1,1))
d=np.cos(angle)*x+np.sin(angle)*y+rng.uniform(-3,3,(n,1,1))
signal=rng.uniform(0.03,0.9,(n,1,1))*np.clip(d+.5,0,1)
blur=sum(signal[:,i:i+5,j:j+5]*a*b for i,a in enumerate([.25,.5,.25]) for j,b in enumerate([.25,.5,.25]))
mix=rng.uniform(.25,1,(n,1,1))
obs=mix*blur+(1-mix)*signal[:,1:-1,1:-1]+rng.normal(size=blur.shape)*rng.uniform(.002,.04,(n,1,1))
center=obs[:,2,2]
near=obs[:,1:4,1:4]
X=np.column_stack([center-near.mean((1,2)),center-obs.mean((1,2)),near.max((1,2))-center,center-near.min((1,2))])*5
Y=(signal[:,3,3]-center)*5
model=MLPRegressor(hidden_layer_sizes=(12,),random_state=8,max_iter=120,tol=1e-6).fit(X[:-5000],Y[:-5000])
print('Held-out mean squared error before and after:',np.mean(Y[-5000:]**2),np.mean((Y[-5000:]-model.predict(X[-5000:]))**2))
params=[model.coefs_[0].T,model.intercepts_[0],model.coefs_[1].ravel(),model.intercepts_[1]]
open('public/studio/model.js','w').write('const weights='+json.dumps([a.round(7).tolist() for a in params])+';\n')
