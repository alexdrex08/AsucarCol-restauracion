package com.sena.meciccolombia.mediccolombia.layout;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.*;

@Service
public class AuroraLayoutService {
    private final AuroraLayoutStore store;
    public AuroraLayoutService(AuroraLayoutStore store){this.store=store;}
    @Transactional(readOnly=true)
    public Snapshot read(long owner) {
        return store.find(owner,false).map(r->snapshot(r.revision(),stored(r.payload()))).orElseGet(()->snapshot(0,Map.of()));
    }
    @Transactional
    public Snapshot save(long owner,String surface,byte[] raw) {
        Update u=update(surface,raw);
        return mutate(owner,u.baseRevision(),layouts->{layouts.put(surface,u.layout());return layouts;});
    }
    @Transactional
    public Snapshot resetAll(long owner,byte[] raw) {
        long revision=reset(raw);
        return mutate(owner,revision,layouts->Map.of());
    }
    private Snapshot mutate(long owner,long expected,java.util.function.UnaryOperator<Map<String,Layout>> change) {
        store.ensure(owner,encode(Map.of()));
        var row=store.find(owner,true).orElseThrow(Corrupt::new);
        Map<String,Layout> current=stored(row.payload());
        snapshot(row.revision(),current);
        if(row.revision()!=expected||row.revision()==MAX_REVISION)throw new Conflict();
        Map<String,Layout> next=change.apply(new LinkedHashMap<>(current));
        String payload=encode(next);
        if(!store.replace(owner,expected,payload))throw new Conflict();
        return snapshot(expected+1,next);
    }
}
