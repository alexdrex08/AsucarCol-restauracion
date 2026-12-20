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
        return mutate(owner,u.baseRevision(),layouts->{layouts.put(surface,u.layout());if(u.favorites()!=null)layouts.put(FAVORITES,u.favorites());if(HOME.equals(surface))replaceShortcuts(layouts,u.shortcuts());return layouts;},Map.of());
    }
    @Transactional
    public Snapshot resetAll(long owner,byte[] raw) {
        long revision=reset(raw);
        return mutate(owner,revision,layouts->Map.of(),Map.of());
    }
    @Transactional
    public Snapshot saveWithPhotos(long owner,byte[] raw,Map<String,byte[]> files) {
        Update u=update(HOME,raw);
        if(files==null||files.isEmpty()||files.size()>16)throw new Invalid();
        Set<String> ids=photoIds(Map.of(HOME,u.layout()));
        Map<String,byte[]> normalized=new LinkedHashMap<>();long total=0;
        for(var file:files.entrySet()){
            if(!ids.contains(file.getKey())||file.getValue()==null||(total+=file.getValue().length)>AuroraPhotoCodec.MAX_BATCH)throw new Invalid();
            normalized.put(file.getKey(),AuroraPhotoCodec.normalize(file.getValue()));
        }
        return mutate(owner,u.baseRevision(),layouts->{layouts.put(HOME,u.layout());if(u.favorites()!=null)layouts.put(FAVORITES,u.favorites());replaceShortcuts(layouts,u.shortcuts());return layouts;},normalized);
    }
    @Transactional(readOnly=true)
    public Optional<byte[]> readPhoto(long owner,String id) {
        if(!photoId(id))return Optional.empty();
        var row=store.find(owner,false);
        if(row.isEmpty()||!photoIds(stored(row.get().payload())).contains(id))return Optional.empty();
        return store.photo(owner,id);
    }
    private static void replaceShortcuts(Map<String,Layout> layouts,Layout shortcuts){
        if(shortcuts==null||shortcuts.placements().isEmpty())layouts.remove(SHORTCUTS);else layouts.put(SHORTCUTS,shortcuts);
    }
    private static Set<String> photoIds(Map<String,Layout> layouts){
        Set<String> ids=new HashSet<>();Layout home=layouts.get(HOME);
        if(home!=null)for(var p:home.placements())if(PHOTO.equals(p.sectionType()))ids.add(p.instanceId());
        return ids;
    }
    private Snapshot mutate(long owner,long expected,java.util.function.UnaryOperator<Map<String,Layout>> change,Map<String,byte[]> photos) {
        store.ensure(owner,encode(Map.of()));
        var row=store.find(owner,true).orElseThrow(Corrupt::new);
        Map<String,Layout> current=stored(row.payload());
        snapshot(row.revision(),current);
        if(row.revision()!=expected||row.revision()==MAX_REVISION)throw new Conflict();
        Map<String,Layout> next=change.apply(new LinkedHashMap<>(current));
        Set<String> before=photoIds(current),after=photoIds(next);
        if(!after.containsAll(photos.keySet()))throw new Invalid();
        for(String id:after)if(!before.contains(id)&&!photos.containsKey(id))throw new Invalid();
        String payload=encode(next);
        if(!store.replace(owner,expected,payload))throw new Conflict();
        for(String id:before)if(!after.contains(id))store.deletePhoto(owner,id);
        photos.forEach((id,jpeg)->store.putPhoto(owner,id,jpeg));
        return snapshot(expected+1,next);
    }
}
