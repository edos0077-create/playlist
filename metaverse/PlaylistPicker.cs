using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;
using UnityEngine.UI;

/// 곡 목록을 불러와 버튼으로 보여주고, 누른 곡을 AudioSource 로 재생한다.
/// 준비: Scroll View 의 Content(Vertical Layout Group) → content,
///       자식에 Text 가 있는 Button 프리팹 → buttonPrefab, 소리가 날 AudioSource → speaker
/// 한글이 나오는 글꼴을 버튼 Text 에 지정해야 한다. 잠긴 곡과 숨긴 곡은 목록에 들어 있지 않다.
public class PlaylistPicker : MonoBehaviour
{
    [Serializable] public class Song { public string id, title, producer, audio, cover, lyrics, played; public long added; }
    [Serializable] class SongList { public Song[] songs; }

    public string listUrl = "https://playlist-6r3.pages.dev/songs.json";
    public float refreshSeconds = 60f;
    public Transform content;
    public Button buttonPrefab;
    public AudioSource speaker;
    /// 선택 사항: 연결하면 "플레이어로 전환" 버튼이 된다. 가사·노래방까지 되는 플레이어를 웹브라우저로 연다
    public Button playerButton;
    public string playerUrl = "https://playlist-6r3.pages.dev/";

    /// 곡이 재생되기 시작할 때 불린다 (멀티플레이 동기화 등에 사용: song.id 를 공유)
    public event Action<Song> SongStarted;

    Coroutine loading;
    AudioClip clip;
    Song current;
    float listened, lastTime;
    bool counted;
    string lastJson;
    readonly List<Button> buttons = new List<Button>();

    /// 듣던 곡을 멈추고 웹브라우저에서 플레이어를 연다
    public void OpenPlayer()
    {
        speaker.Pause();
        Application.OpenURL(current != null ? playerUrl + "?at=" + current.id : playerUrl);
    }

    IEnumerator Start()
    {
        if (playerButton != null) playerButton.onClick.AddListener(OpenPlayer);
        while (true) // 플레이리스트에 곡이 추가되면 자동으로 목록에 나타난다
        {
            yield return Refresh();
            yield return new WaitForSecondsRealtime(Mathf.Max(10f, refreshSeconds));
        }
    }

    IEnumerator Refresh()
    {
        using (var req = UnityWebRequest.Get(listUrl))
        {
            yield return req.SendWebRequest();
            if (req.result != UnityWebRequest.Result.Success)
            {
                Debug.LogWarning("곡 목록을 불러오지 못했어요: " + req.error);
                yield break;
            }
            var json = req.downloadHandler.text;
            if (json == lastJson) yield break;
            var list = JsonUtility.FromJson<SongList>(json);
            lastJson = json;

            foreach (var old in buttons) Destroy(old.gameObject);
            buttons.Clear();
            foreach (var song in list.songs)
            {
                var s = song;
                var button = Instantiate(buttonPrefab, content);
                button.GetComponentInChildren<Text>().text = s.title + "\n" + s.producer;
                button.onClick.AddListener(() => Play(s));
                buttons.Add(button);
            }
        }
    }

    public void Play(Song song)
    {
        if (loading != null) StopCoroutine(loading); // 빠르게 여러 곡을 누르면 마지막 곡만
        loading = StartCoroutine(LoadAndPlay(song));
    }

    /// 20초(40초보다 짧은 곡은 절반) 이상 들으면 플레이리스트의 재생 횟수를 1 올린다
    void Update()
    {
        if (current == null || clip == null || speaker.clip != clip || !speaker.isPlaying) return;
        if (speaker.time < 1.5f && lastTime > clip.length - 2f) { listened = 0f; counted = false; } // 반복 재생은 한 바퀴마다 1회
        lastTime = speaker.time;
        if (counted) return;
        listened += Time.unscaledDeltaTime;
        if (listened < Mathf.Min(20f, clip.length / 2f)) return;
        counted = true;
        StartCoroutine(CountPlay(current.played));
    }

    IEnumerator CountPlay(string url)
    {
        for (var n = 1; n <= 5; n++)
        {
            using (var req = UnityWebRequest.Get(url))
            {
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success) yield break;
            }
            yield return new WaitForSecondsRealtime(1.5f * n);
        }
    }

    IEnumerator LoadAndPlay(Song song)
    {
        using (var req = UnityWebRequestMultimedia.GetAudioClip(song.audio, AudioType.MPEG))
        {
            yield return req.SendWebRequest();
            if (req.result != UnityWebRequest.Result.Success)
            {
                Debug.LogError(song.title + " 재생 실패: " + req.error);
                yield break;
            }
            var next = DownloadHandlerAudioClip.GetContent(req);
            speaker.Stop();
            speaker.clip = next;
            speaker.Play();
            if (clip != null) Destroy(clip); // 이전 곡 메모리 정리
            clip = next;
            current = song;
            listened = lastTime = 0f;
            counted = false;
            SongStarted?.Invoke(song);
        }
    }
}
